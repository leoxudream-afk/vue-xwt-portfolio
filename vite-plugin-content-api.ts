import type { Connect, Plugin } from 'vite'
import { loadEnv } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Dirent } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

const ROOT = process.cwd()
const DATA_FILE = path.join(ROOT, 'src/data/portfolio.json')
const DEFAULT_FILE = path.join(ROOT, 'src/data/portfolio.default.json')
const PUBLIC_DIR = path.join(ROOT, 'public')
const IMAGES_DIR = path.join(PUBLIC_DIR, 'images')
const FILES_DIR = path.join(PUBLIC_DIR, 'files')
const COLLECTION_PDF_PREFIX = 'collection-'
const VISITS_FILE = path.join(ROOT, 'src/data/visits.json')
const MAX_VISIT_RECORDS = 10000
const VISIT_DEDUP_WINDOW = 8000
const VISIT_SOURCES = new Set(['address', 'qr'])
const ENV = loadEnv(process.env.NODE_ENV === 'production' ? 'production' : 'development', ROOT, '')
const ONLINE_VISITS_URL = ENV.ONLINE_VISITS_URL || 'https://xwtportfolio.netlify.app/.netlify/functions/visits-count'
const VISITS_TOKEN = ENV.VISITS_TOKEN || ''

const SECTIONS = new Set([
  'galleryWorks',
  'annualShowcase',
  'workCategories',
  'careerList',
  'stats',
  'tags',
  'personalWorks',
  'strengths',
  'contactInfo',
  'siteAssets',
  'portfolioCollections',
])

const MEDIA_EXT = /\.(png|jpe?g|webp|gif|svg|avif|mp4|webm|mov|pdf)$/i

const AUTH_FILE = path.join(ROOT, 'admin-auth.json')
const DEFAULT_PASSWORD = 'admin123'
const SESSION_COOKIE = 'xwt_admin'
const SESSION_MAX_AGE = 7 * 24 * 60 * 60

interface AuthRecord {
  salt: string
  hash: string
  secret: string
  version: number
}

type VisitSource = 'address' | 'qr'

interface VisitRecord {
  id: string
  ts: string
  date: string
  source: VisitSource
  path: string
  categoryId: string
  visitorId: string
  referrer: string
  userAgent: string
  language: string
  screen: string
}

interface VisitStore {
  version: number
  records: VisitRecord[]
}

function hashPassword(password: string, salt: string) {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

async function readAuth(): Promise<AuthRecord> {
  try {
    const parsed = JSON.parse(await fs.readFile(AUTH_FILE, 'utf8')) as Partial<AuthRecord>
    return { ...parsed, version: parsed.version ?? 1 } as AuthRecord
  } catch {
    const salt = crypto.randomBytes(16).toString('hex')
    const record: AuthRecord = {
      salt,
      hash: hashPassword(DEFAULT_PASSWORD, salt),
      secret: crypto.randomBytes(32).toString('hex'),
      version: 1,
    }
    const temp = `${AUTH_FILE}.tmp`
    await fs.writeFile(temp, JSON.stringify(record, null, 2), 'utf8')
    await fs.rename(temp, AUTH_FILE)
    return record
  }
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function verifyPassword(password: string, record: AuthRecord) {
  return safeEqual(hashPassword(password, record.salt), record.hash)
}

function signSession(record: AuthRecord, maxAge: number) {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + maxAge * 1000, v: record.version })).toString('base64url')
  const signature = crypto.createHmac('sha256', record.secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function verifySession(token: string | undefined, record: AuthRecord) {
  if (!token) return false
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false
  if (!safeEqual(signature, crypto.createHmac('sha256', record.secret).update(payload).digest('base64url'))) return false
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp: number; v?: number }
    return data.exp > Date.now() && data.v === record.version
  } catch {
    return false
  }
}

function cookieToken(req: IncomingMessage) {
  const cookie = req.headers.cookie || ''
  const entry = cookie.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${SESSION_COOKIE}=`))
  return entry ? decodeURIComponent(entry.slice(SESSION_COOKIE.length + 1)) : undefined
}

function isAuthenticated(req: IncomingMessage, record: AuthRecord) {
  return verifySession(cookieToken(req), record)
}

function setCookie(res: ServerResponse, token: string, maxAge: number) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`)
}

function send(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function body(req: IncomingMessage, limit = 50 * 1024 * 1024) {
  let raw = ''
  for await (const chunk of req) {
    raw += chunk.toString()
    if (raw.length > limit) throw new Error('请求体过大')
  }
  return raw ? JSON.parse(raw) : {}
}

async function readData() {
  return JSON.parse(await fs.readFile(DATA_FILE, 'utf8'))
}

async function writeData(data: unknown) {
  const temp = `${DATA_FILE}.tmp`
  await fs.writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  await fs.rename(temp, DATA_FILE)
}

async function readVisits(): Promise<VisitStore> {
  try {
    const parsed = JSON.parse(await fs.readFile(VISITS_FILE, 'utf8')) as Partial<VisitStore>
    return {
      version: parsed.version ?? 1,
      records: Array.isArray(parsed.records) ? parsed.records : [],
    }
  } catch {
    return { version: 1, records: [] }
  }
}

async function writeVisits(store: VisitStore) {
  await fs.mkdir(path.dirname(VISITS_FILE), { recursive: true })
  const temp = `${VISITS_FILE}.${process.pid}.tmp`
  await fs.writeFile(temp, `${JSON.stringify(store, null, 2)}\n`, 'utf8')
  await fs.rename(temp, VISITS_FILE)
}

function cleanText(value: unknown, max: number) {
  return String(value ?? '').trim().slice(0, max)
}

function localDateKey(time: number) {
  const date = new Date(time)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function summarizeVisits(records: VisitRecord[]) {
  const today = localDateKey(Date.now())
  const unique = (list: VisitRecord[]) => new Set(list.map((item) => item.visitorId)).size
  const address = records.filter((item) => item.source === 'address')
  const qr = records.filter((item) => item.source === 'qr')
  const todayRecords = records.filter((item) => item.date === today)
  const dailyCounts = new Map<string, number>()
  const routeCounts = new Map<string, number>()

  records.forEach((item) => {
    dailyCounts.set(item.date, (dailyCounts.get(item.date) || 0) + 1)
    const route = item.categoryId || (item.path.includes('#/works/') ? '栏目页' : '首页')
    routeCounts.set(route, (routeCounts.get(route) || 0) + 1)
  })

  return {
    totalVisits: records.length,
    totalVisitors: unique(records),
    todayVisits: todayRecords.length,
    todayVisitors: unique(todayRecords),
    addressVisits: address.length,
    addressVisitors: unique(address),
    qrVisits: qr.length,
    qrVisitors: unique(qr),
    address: { visits: address.length, visitors: unique(address) },
    qr: { visits: qr.length, visitors: unique(qr) },
    source: 'local',
    daily: [...dailyCounts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, visits]) => ({ date, visits })),
    routes: [...routeCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([route, visits]) => ({ route, visits })),
    lastVisitAt: records.length ? records[records.length - 1]!.ts : null,
  }
}

async function listFiles(dir: string, prefix: string) {
  let entries: Dirent<string>[] = []
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const files = entries.filter(
    (entry) => entry.isFile() && !entry.name.startsWith('.') && MEDIA_EXT.test(entry.name),
  )
  return Promise.all(
    files.map(async (entry) => {
      const stat = await fs.stat(path.join(dir, entry.name))
      return {
        name: entry.name,
        path: `${prefix}${entry.name}`,
        size: stat.size,
        modified: stat.mtime.toISOString(),
      }
    }),
  )
}

function collectionPdfName(collection: { id?: string }) {
  const id = String(collection.id || 'default').replace(/[^a-z0-9_-]/gi, '-')
  return `${COLLECTION_PDF_PREFIX}${id}.pdf`
}

function fitPdfRect(width: number, height: number) {
  const pageW = 841.89
  const pageH = 595.28
  const margin = 28
  const scale = Math.min((pageW - margin * 2) / width, (pageH - margin * 2) / height)
  const w = width * scale
  const h = height * scale
  return { x: (pageW - w) / 2, y: (pageH - h) / 2, w, h }
}

async function loadPdfImage(src: string) {
  if (typeof src !== 'string' || !src.trim()) return null
  let input: string | Buffer

  if (/^https?:\/\//i.test(src)) {
    const response = await fetch(src)
    if (!response.ok) return null
    input = Buffer.from(await response.arrayBuffer())
  } else {
    const clean = src.split('?')[0]!
    const match = clean.match(/^\/(?:images|icons)\/(.+)\.(png|jpe?g)$/i)
    let filePath = path.join(PUBLIC_DIR, clean.replace(/^\/+/, ''))
    if (match) {
      const optimized = path.join(PUBLIC_DIR, 'images-opt', `${match[1]}-800.webp`)
      try {
        await fs.access(optimized)
        filePath = optimized
      } catch {
        // 未生成 WebP 时使用原图
      }
    }
    try {
      await fs.access(filePath)
    } catch {
      return null
    }
    input = filePath
  }

  const sharp = (await import('sharp')).default
  const { data, info } = await sharp(input)
    .rotate()
    .jpeg({ quality: 84 })
    .toBuffer({ resolveWithObject: true })
  return {
    dataUrl: `data:image/jpeg;base64,${data.toString('base64')}`,
    width: info.width,
    height: info.height,
  }
}

async function buildCollectionPdf(collection: { id?: string; title?: string; titleEn?: string; cover?: string; media?: { type?: string; src?: string; poster?: string }[] }) {
  const sources: string[] = []
  if (collection.cover) sources.push(collection.cover)
  ;(collection.media || []).forEach((item) => {
    const src = item.type === 'video' ? item.poster : item.src
    if (src) sources.push(src)
  })

  const images: { dataUrl: string; width: number; height: number }[] = []
  for (const src of sources) {
    const image = await loadPdfImage(src)
    if (image) images.push(image)
  }
  if (!images.length) return null

  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4', compress: true })
  pdf.setProperties({
    title: collection.titleEn || collection.title || 'Portfolio',
    subject: collection.title || 'UI/UX Portfolio',
    author: 'XWT',
  })

  images.forEach((image, index) => {
    if (index > 0) pdf.addPage()
    const rect = fitPdfRect(image.width, image.height)
    if (index === 0) {
      pdf.setFillColor(6, 8, 11)
      pdf.rect(0, 0, 841.89, 595.28, 'F')
    }
    pdf.addImage(image.dataUrl, 'JPEG', rect.x, rect.y, rect.w, rect.h)
    if (index > 0) {
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8)
      pdf.setTextColor(150)
      pdf.text(`${index + 1} / ${images.length}`, 813.89, 581.28, { align: 'right' })
    }
  })

  return Buffer.from(pdf.output('arraybuffer'))
}

async function generateCollectionPdfs() {
  await fs.mkdir(FILES_DIR, { recursive: true })
  const data = await readData()
  const collections = Array.isArray(data.portfolioCollections) ? data.portfolioCollections : []
  const active = new Set<string>()

  for (const collection of collections) {
    const pdf = await buildCollectionPdf(collection)
    const name = collectionPdfName(collection)
    const target = path.join(FILES_DIR, name)
    if (pdf) {
      await fs.writeFile(target, pdf)
      active.add(name)
    } else {
      await fs.rm(target, { force: true })
    }
  }

  const entries = await fs.readdir(FILES_DIR)
  await Promise.all(entries
    .filter((name) => name.startsWith(COLLECTION_PDF_PREFIX) && name.endsWith('.pdf') && !active.has(name))
    .map((name) => fs.rm(path.join(FILES_DIR, name), { force: true })))

  return { generated: active.size, files: [...active].map((name) => `/files/${name}`) }
}

const middleware: Connect.NextHandleFunction = async (req, res, next) => {
  const url = new URL(req.url || '/', 'http://localhost')
  const pathname = decodeURIComponent(url.pathname)

  if (!pathname.startsWith('/api/')) return next()

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return send(res, 200, { ok: true, service: 'xwt-content-api', time: new Date().toISOString() })
    }

    if (pathname === '/api/auth/status' && req.method === 'GET') {
      const record = await readAuth()
      const data = await readData()
      return send(res, 200, {
        required: true,
        isDefault: verifyPassword(DEFAULT_PASSWORD, record),
        loginBackground: data.siteAssets?.loginBackground || '',
      })
    }

    if (pathname === '/api/auth/session' && req.method === 'GET') {
      const record = await readAuth()
      return send(res, 200, { authenticated: isAuthenticated(req, record) })
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const payload = await body(req)
      const record = await readAuth()
      if (!verifyPassword(String(payload.password || ''), record)) {
        return send(res, 401, { error: '密码不正确' })
      }
      const maxAge = payload.remember ? 30 * 24 * 60 * 60 : SESSION_MAX_AGE
      setCookie(res, signSession(record, maxAge), maxAge)
      return send(res, 200, { ok: true })
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      const record = await readAuth()
      record.version += 1
      await fs.writeFile(AUTH_FILE, JSON.stringify(record, null, 2), 'utf8')
      res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)
      return send(res, 200, { ok: true })
    }

    if (pathname === '/api/auth/password' && req.method === 'PUT') {
      const record = await readAuth()
      if (!isAuthenticated(req, record)) return send(res, 401, { error: '登录已过期，请重新登录' })
      const payload = await body(req)
      const current = String(payload.current || '')
      const next = String(payload.next || '')
      if (!verifyPassword(current, record)) return send(res, 400, { error: '当前密码不正确' })
      if (next.length < 6) return send(res, 400, { error: '新密码至少需要 6 位' })
      const salt = crypto.randomBytes(16).toString('hex')
      record.salt = salt
      record.hash = hashPassword(next, salt)
      record.version += 1
      await fs.writeFile(AUTH_FILE, JSON.stringify(record, null, 2), 'utf8')
      return send(res, 200, { ok: true })
    }

    // 访问上报是前台公开接口，需放在后台鉴权之前
    if (pathname === '/api/visits' && req.method === 'POST') {
      const payload = await body(req)
      const userAgent = cleanText(payload.userAgent || req.headers['user-agent'], 500)
      const querySource = url.searchParams.get('src') || ''
      const sourceRaw = String(payload.source || querySource || 'address').toLowerCase()
      const source: VisitSource = sourceRaw === 'qr' || sourceRaw === 'qrcode' || sourceRaw === 'wechat-qr' ? 'qr' : 'address'
      const fallbackId = crypto
        .createHash('sha256')
        .update(`${req.socket.remoteAddress || ''}|${userAgent}`)
        .digest('hex')
        .slice(0, 32)
      const visitorId = cleanText(payload.visitorId, 64) || fallbackId
      const visitPath = cleanText(payload.path, 200) || '/'
      const categoryId = cleanText(payload.categoryId, 60)
      const now = Date.now()
      const store = await readVisits()

      const duplicated = store.records.some((item) =>
        item.visitorId === visitorId &&
        item.path === visitPath &&
        item.source === source &&
        now - Date.parse(item.ts) < VISIT_DEDUP_WINDOW,
      )
      if (duplicated) return send(res, 200, { ok: true, recorded: false, reason: 'duplicate' })

      const record: VisitRecord = {
        id: crypto.randomUUID(),
        ts: new Date(now).toISOString(),
        date: localDateKey(now),
        source,
        path: visitPath,
        categoryId,
        visitorId,
        referrer: cleanText(payload.referrer || req.headers.referer, 500),
        userAgent,
        language: cleanText(payload.language, 40),
        screen: cleanText(payload.screen, 40),
      }
      store.records.push(record)
      if (store.records.length > MAX_VISIT_RECORDS) {
        store.records = store.records.slice(-MAX_VISIT_RECORDS)
      }
      await writeVisits(store)
      return send(res, 200, { ok: true, recorded: true, id: record.id })
    }

    if (!isAuthenticated(req, await readAuth())) {
      return send(res, 401, { error: '请先登录' })
    }

    if (pathname === '/api/collections/pdf' && req.method === 'POST') {
      const result = await generateCollectionPdfs()
      return send(res, 200, { ok: true, ...result })
    }

    // 后台只拉线上数量：令牌保存在服务端环境变量，不下发到浏览器
    if (pathname === '/api/visits/online' && req.method === 'GET') {
      if (!VISITS_TOKEN) {
        return send(res, 503, { error: '本地未配置 VISITS_TOKEN，暂时无法显示线上访问数量' })
      }
      const response = await fetch(ONLINE_VISITS_URL, {
        headers: { 'x-visits-token': VISITS_TOKEN },
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({ error: '线上统计响应解析失败' }))
      if (!response.ok) return send(res, response.status, payload)
      return send(res, 200, payload)
    }

    if (pathname === '/api/visits/summary' && req.method === 'GET') {
      const store = await readVisits()
      return send(res, 200, summarizeVisits(store.records))
    }

    if (pathname === '/api/visits' && req.method === 'GET') {
      const store = await readVisits()
      const filter = url.searchParams.get('source')
      const filtered = filter && VISIT_SOURCES.has(filter)
        ? store.records.filter((item) => item.source === filter)
        : store.records
      const parsedLimit = Number(url.searchParams.get('limit'))
      const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(Math.floor(parsedLimit), 5000)
        : 500
      return send(res, 200, {
        records: filtered.slice(-limit).reverse(),
        total: filtered.length,
        generatedAt: new Date().toISOString(),
      })
    }

    if (pathname === '/api/content' && req.method === 'GET') {
      return send(res, 200, await readData())
    }

    if (pathname === '/api/content/reset' && req.method === 'POST') {
      const fresh = JSON.parse(await fs.readFile(DEFAULT_FILE, 'utf8'))
      await writeData(fresh)
      return send(res, 200, { ok: true, message: '已恢复默认内容' })
    }

    const sectionMatch = pathname.match(/^\/api\/content\/([^/]+)$/)
    if (sectionMatch && req.method === 'PUT') {
      const section = sectionMatch[1]
      if (!SECTIONS.has(section)) return send(res, 400, { error: `未知的数据模块: ${section}` })
      const payload = await body(req)
      if (!('value' in payload)) return send(res, 400, { error: '缺少 value 字段' })
      const data = await readData()
      data[section] = payload.value
      await writeData(data)
      return send(res, 200, { ok: true, section, savedAt: new Date().toISOString() })
    }

    if (pathname === '/api/media' && req.method === 'GET') {
      const [images, icons, files, root] = await Promise.all([
        listFiles(IMAGES_DIR, '/images/'),
        listFiles(path.join(PUBLIC_DIR, 'icons'), '/icons/'),
        listFiles(FILES_DIR, '/files/'),
        listFiles(PUBLIC_DIR, '/'),
      ])
      return send(res, 200, [...images, ...icons, ...files, ...root].sort((a, b) => a.name.localeCompare(b.name)))
    }

    if (pathname === '/api/media/upload' && req.method === 'POST') {
      const payload = await body(req)
      const name = String(payload.name || '').trim()
      const data = String(payload.data || '')
      if (!/^[\w\u4e00-\u9fa5. -]+$/.test(name) || name.includes('..')) {
        return send(res, 400, { error: '文件名不合法' })
      }
      if (!MEDIA_EXT.test(name)) return send(res, 400, { error: '仅支持图片、视频或 PDF 文件' })
      const buffer = Buffer.from(data, 'base64')
      if (!buffer.length) return send(res, 400, { error: '文件内容为空' })
      if (/\.svg$/i.test(name)) {
        const svg = buffer.toString('utf8').toLowerCase()
        if (/<script|on\w+\s*=|<foreignobject|javascript:/.test(svg)) {
          return send(res, 400, { error: 'SVG 含有不安全内容，已拒绝上传' })
        }
      }
      const isPdf = /\.pdf$/i.test(name)
      const targetDir = isPdf ? FILES_DIR : IMAGES_DIR
      await fs.mkdir(targetDir, { recursive: true })
      await fs.writeFile(path.join(targetDir, name), buffer)
      return send(res, 200, { ok: true, path: `${isPdf ? '/files' : '/images'}/${name}`, size: buffer.length })
    }

    if (pathname === '/api/media' && req.method === 'DELETE') {
      const target = url.searchParams.get('path') || ''
      const match = target.match(/^\/(images|files)\/([\w\u4e00-\u9fa5. -]+)$/)
      if (!match) return send(res, 400, { error: '仅允许删除 /images/ 或 /files/ 下的文件' })
      await fs.unlink(path.join(match[1] === 'files' ? FILES_DIR : IMAGES_DIR, match[2]))
      return send(res, 200, { ok: true, message: '文件已删除' })
    }

    return send(res, 404, { error: '接口不存在' })
  } catch (error) {
    console.error('[content-api]', error)
    return send(res, 500, { error: '服务器内部错误，请稍后重试' })
  }
}

export function contentApiPlugin(): Plugin {
  return {
    name: 'xwt-content-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}
