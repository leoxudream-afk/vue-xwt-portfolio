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

let notifyContentReload: (() => void) | null = null
function broadcastContentReload() {
  try {
    notifyContentReload?.()
  } catch {
    // 预览服务可能没有 WebSocket 客户端，忽略即可
  }
}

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
  'resume',
])

const MEDIA_EXT = /\.(png|jpe?g|webp|gif|svg|avif|mp4|webm|mov|pdf)$/i
const OPTIMIZED_IMAGES_DIR = path.join(PUBLIC_DIR, 'images-opt')
const WEBP_SOURCE_EXT = /\.(png|jpe?g)$/i

async function writeUniqueMediaFile(dir: string, originalName: string, buffer: Buffer): Promise<string> {
  const ext = path.extname(originalName).toLowerCase()
  const rawExt = ext.replace(/^\./, '')
  const prefix = rawExt === 'pdf' ? 'file' : /^(mp4|webm|mov)$/i.test(rawExt) ? 'video' : 'image'
  const timestamp = Date.now().toString(36)
  for (let attempt = 0; attempt < 10; attempt++) {
    const name = `${prefix}-${timestamp}-${crypto.randomBytes(8).toString('hex')}${ext}`
    try {
      await fs.writeFile(path.join(dir, name), buffer, { flag: 'wx' })
      return name
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
  }
  throw new Error('无法生成唯一文件名')
}

async function ensureWebpVariants(name: string, buffer: Buffer): Promise<void> {
  if (!WEBP_SOURCE_EXT.test(name)) return
  const base = path.parse(name).name
  const { default: sharp } = await import('sharp')
  await fs.mkdir(OPTIMIZED_IMAGES_DIR, { recursive: true })
  await Promise.all([800, 1000, 1600].map(async (width) => {
    const webp = await sharp(buffer)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 72, effort: 5, smartSubsample: true })
      .toBuffer()
    await fs.writeFile(path.join(OPTIMIZED_IMAGES_DIR, `${base}-${width}.webp`), webp)
  }))
}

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
  broadcastContentReload()
}

type ResumelikeData = Record<string, any>

// 以简历数据为准，把简历内容反向同步到站点其它模块，消除重复维护导致的内容漂移。
// 防御性处理：空值不覆盖站点已有数据；只更新字段存在且非空的项。
export function syncResumeToSite(data: ResumelikeData) {
  const resume = data.resume as ResumelikeData | undefined
  if (!resume) return

  // 联系方式：电话 / 邮箱（保留站点微信）
  const contact = resume.contact as ResumelikeData | undefined
  if (contact && data.contactInfo && typeof data.contactInfo === 'object') {
    if (typeof contact.phone === 'string' && contact.phone.trim()) data.contactInfo.phone = contact.phone.trim()
    if (typeof contact.email === 'string' && contact.email.trim()) data.contactInfo.email = contact.email.trim()
  }

  // 工作经历：time / company / role / desc（desc 由工作亮点拼接）
  if (Array.isArray(resume.careers) && Array.isArray(data.careerList)) {
    const careers = resume.careers as ResumelikeData[]
    data.careerList = careers.slice(0, data.careerList.length).map((career) => {
      const details = Array.isArray(career.details)
        ? career.details.filter((item: unknown) => typeof item === 'string' && item.trim())
        : []
      return {
        time: String(career.time || ''),
        company: String(career.company || ''),
        role: String(career.role || ''),
        desc: details.join('；'),
      }
    })
  }

  // 工作年限：从基础信息「工作经验」行提取，同步到站点 stats 的设计经验项
  if (Array.isArray(resume.basicInfo) && Array.isArray(data.stats)) {
    const expRow = (resume.basicInfo as ResumelikeData[]).find((row) => {
      const label = String(row?.label || '').replace(/\s/g, '')
      return label.includes('工作经验') || label.includes('工作年限')
    })
    const match = expRow ? String(expRow.value || '').match(/\d+/) : null
    if (match) {
      const years = match[0]
      const stat = (data.stats as ResumelikeData[]).find((item) => String(item?.label || '').includes('设计经验'))
      if (stat) stat.num = years
    }
  }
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

function getPdfPageSize(width: number, height: number) {
  const maxSide = 1600
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return {
    width: width * scale,
    height: height * scale,
    orientation: width >= height ? ('landscape' as const) : ('portrait' as const),
  }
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
    const filePath = path.join(PUBLIC_DIR, clean.replace(/^\/+/, ''))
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
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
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
  const firstPage = getPdfPageSize(images[0]!.width, images[0]!.height)
  const pdf = new jsPDF({
    orientation: firstPage.orientation,
    unit: 'pt',
    format: [firstPage.width, firstPage.height],
    compress: true,
  })
  pdf.setProperties({
    title: collection.titleEn || collection.title || 'Portfolio',
    subject: collection.title || 'UI/UX Portfolio',
    author: 'XWT',
  })

  images.forEach((image, index) => {
    const page = getPdfPageSize(image.width, image.height)
    if (index > 0) pdf.addPage([page.width, page.height], page.orientation)
    pdf.addImage(image.dataUrl, 'JPEG', 0, 0, page.width, page.height)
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

interface ResumeInfoRow {
  label?: string
  value?: string
}

interface ResumeCareer {
  time?: string
  company?: string
  role?: string
  details?: string[]
}

interface ResumePayload {
  name?: string
  jobTitle?: string
  avatar?: string
  qr?: string
  qrLabel?: string
  summary?: string
  basicInfo?: ResumeInfoRow[]
  contact?: { phone?: string; email?: string }
  skills?: string[]
  careers?: ResumeCareer[]
}

const XML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

function escapeXml(value: unknown) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => XML_ESCAPE[char]!)
}

function wrapLines(value: unknown, maxChars: number) {
  const text = String(value ?? '').trim()
  if (!text) return []
  const lines: string[] = []
  for (const paragraph of text.split(/\n+/)) {
    let line = ''
    for (const char of paragraph) {
      line += char
      if (line.length >= maxChars) {
        lines.push(line)
        line = ''
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

function svgTextLines(lines: string[], x: number, y: number, lineHeight: number, fontSize: number, fill: string, extra = '') {
  return lines
    .map((line, index) => `<text x="${x}" y="${y + index * lineHeight}" font-size="${fontSize}" fill="${fill}" font-family="'PingFang SC','Microsoft YaHei',sans-serif" ${extra}>${escapeXml(line)}</text>`)
    .join('')
}

async function resumeAsset(src: string, size: number, fit: 'cover' | 'contain' = 'cover', background = '#0a1b2c') {
  if (typeof src !== 'string' || !src.trim()) return ''
  let input: string | Buffer

  if (/^https?:\/\//i.test(src)) {
    const response = await fetch(src)
    if (!response.ok) return ''
    input = Buffer.from(await response.arrayBuffer())
  } else {
    const filePath = path.join(PUBLIC_DIR, String(src).split('?')[0]!.replace(/^\/+/, ''))
    try {
      await fs.access(filePath)
    } catch {
      return ''
    }
    input = filePath
  }

  const sharp = (await import('sharp')).default
  const buffer = await sharp(input)
    .rotate()
    .resize(size, size, { fit, position: 'attention', background })
    .png()
    .toBuffer()
  return `data:image/png;base64,${buffer.toString('base64')}`
}

function shorten(value: unknown, max: number) {
  const text = String(value ?? '')
  return text.length > max ? `${text.slice(0, max)}…` : text
}

async function transparenitizeWhite(buffer: Buffer) {
  const sharp = (await import('sharp')).default
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const channels = info.channels
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i]!
    const g = data[i + 1]!
    const b = data[i + 2]!
    const brightness = (r + g + b) / 3
    const saturation = Math.max(r, g, b) - Math.min(r, g, b)
    if (brightness > 212 && saturation < 42) {
      data[i + 3] = 0
    } else if (brightness > 184 && saturation < 58) {
      data[i + 3] = Math.min(data[i + 3]!, Math.round(((214 - brightness) / 30) * 255))
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels } }).png().toBuffer()
}

async function resumeAssetData(src: string, width?: number, height?: number, removeWhite = false) {
  if (typeof src !== 'string' || !src.trim()) return ''
  let input: string | Buffer

  if (/^https?:\/\//i.test(src)) {
    const response = await fetch(src)
    if (!response.ok) return ''
    input = Buffer.from(await response.arrayBuffer())
  } else {
    const filePath = path.join(PUBLIC_DIR, String(src).split('?')[0]!.replace(/^\/+/, ''))
    try {
      await fs.access(filePath)
    } catch {
      return ''
    }
    input = filePath
  }

  const sharp = (await import('sharp')).default
  let pipeline = sharp(input).rotate()
  if (width && height) pipeline = pipeline.resize(width, height, { fit: 'fill' })
  let buffer = await pipeline.png().toBuffer()
  if (removeWhite) buffer = await transparenitizeWhite(buffer)
  return `data:image/png;base64,${buffer.toString('base64')}`
}

async function resumeIconSet() {
  const sharp = (await import('sharp')).default
  const input = path.join(PUBLIC_DIR, 'resume-elements/icons.png')
  try {
    await fs.access(input)
  } catch {
    return [] as string[]
  }
  const metadata = await sharp(input).metadata()
  const cellW = Math.floor((metadata.width || 1080) / 3)
  const cellH = Math.floor((metadata.height || 1080) / 2)
  const size = Math.min(Math.round(cellW * 0.84), Math.round(cellH * 0.56))

  const jobs: Promise<string>[] = []
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const left = col * cellW + Math.round((cellW - size) / 2)
      const top = row * cellH + Math.round(cellH * 0.22)
      jobs.push(
        sharp(input)
          .extract({ left, top, width: size, height: size })
          .png()
          .toBuffer()
          .then(async (buffer) => {
            const clean = await transparenitizeWhite(buffer)
            return `data:image/png;base64,${clean.toString('base64')}`
          }),
      )
    }
  }
  return Promise.all(jobs)
}

interface ResumeAssets {
  template: string
  icons: string[]
}

type ResumeTheme = 'dark' | 'light'

interface ResumeThemeTokens {
  title: string
  summary: string
  body: string
  skill: string
  detail: string
  muted: string
  gold: string
  chipFill: string
  chipStroke: string
  chipText: string
  chipTextStrong: string
  divider: string
  dividerAccent: string
  badgeFill: string
  qrFrame: string
  qrInner: string
  qrPaper: string
  qrBtnText: string
  dot: string
  skillDot: string
}

const RESUME_THEMES: Record<ResumeTheme, ResumeThemeTokens> = {
  dark: {
    title: '#ffffff',
    summary: '#b7c9d9',
    body: '#e6eef5',
    skill: '#d7e4ee',
    detail: '#c5d6e4',
    muted: '#9fb4c6',
    gold: '#e6c265',
    chipFill: '#16304a',
    chipStroke: '#8e7440',
    chipText: '#e4c878',
    chipTextStrong: '#e8c877',
    divider: '#2a4a66',
    dividerAccent: '#2b7fb0',
    badgeFill: '#102740',
    qrFrame: '#0b2740',
    qrInner: '#9ff4ff',
    qrPaper: '#f4f7f9',
    qrBtnText: '#081000',
    dot: '#d8b45a',
    skillDot: '#d8b45a',
  },
  light: {
    title: '#1f2937',
    summary: '#5b6472',
    body: '#374151',
    skill: '#414b5a',
    detail: '#4b5563',
    muted: '#6b7280',
    gold: '#b2861f',
    chipFill: '#f7f3e8',
    chipStroke: '#d8bd7a',
    chipText: '#7a5c14',
    chipTextStrong: '#6f5210',
    divider: '#e5e8ec',
    dividerAccent: '#c9a44c',
    badgeFill: '#f7f3e8',
    qrFrame: '#ffffff',
    qrInner: '#d8bd7a',
    qrPaper: '#ffffff',
    qrBtnText: '#2b2008',
    dot: '#b2861f',
    skillDot: '#c9a44c',
  },
}

function buildResumeSvg(resume: ResumePayload, avatar: string, qr: string, assets: ResumeAssets, theme: ResumeTheme = 'dark') {
  const t = RESUME_THEMES[theme]
  const isLight = theme === 'light'
  const worksTitleShift = isLight ? 0 : -2
  const qrShift = isLight ? 0 : -24
  const contactShift = isLight ? 0 : -16
  const name = String(resume.name || '个人简历')
  const jobTitle = String(resume.jobTitle || '')
  const summaryLines = wrapLines(resume.summary, 34).slice(0, 3)
  const basicRows = (resume.basicInfo || []).slice(0, 6).filter((row) => row?.label || row?.value)
  const contact = resume.contact || {}
  const skills = (resume.skills || []).slice(0, 6).filter(Boolean)
  const careers = (resume.careers || []).slice(0, 3).filter(Boolean)

  const iconPaths: Record<string, string> = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
    phone: '<path d="M20.5 16.4v2.7a2 2 0 0 1-2.2 2 17 17 0 0 1-7.4-2.6 15 15 0 0 1-4.6-4.6A17 17 0 0 1 3.6 6.5a2 2 0 0 1 2-2.2h2.7a2 2 0 0 1 2 1.7c.1.9.3 1.7.6 2.5a2 2 0 0 1-.45 2.1L9 11.6a13 13 0 0 0 5 5l1.1-1.1a2 2 0 0 1 2.1-.45c.8.3 1.6.5 2.5.6a2 2 0 0 1 1.8 1.75Z"/>',
    mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6.5 9 6.5 9-6.5"/>',
    layers: '<path d="m12 2.8 9 4.8-9 4.8-9-4.8 9-4.8Z"/><path d="m3 12.4 9 4.8 9-4.8"/><path d="m3 17 9 4.8 9-4.8"/>',
    briefcase: '<rect x="2.5" y="7" width="19" height="13.5" rx="2"/><path d="M8.5 7V5.2A2.2 2.2 0 0 1 10.7 3h2.6a2.2 2.2 0 0 1 2.2 2.2V7"/><path d="M2.5 12.5h19"/>',
  }
  const icon = (type: keyof typeof iconPaths, x: number, y: number, size: number, opacity = 1) => {
    const path = iconPaths[type]
    if (!path) return ''
    const scale = (size / 24).toFixed(4)
    return `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${t.gold}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}">${path}</g>`
  }
  // 深浅是两套独立样式：模板底图已自带分隔线，深色版不再叠加代码绘制的横线；浅色版保留自己的排版线。
  const rule = (x1: number, y1: number, x2: number, y2: number, stroke = t.divider, width = 1) =>
    isLight
      ? `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" />`
      : ''

  const skillsY = 320
  const skillRows = skills.map((skill) => wrapLines(skill, 34).slice(0, 2))
  let skillCursor = 360
  const skillMarkup = skillRows.map((lines) => {
    const safeLines = lines.length ? lines : ['']
    const markup = `
      <circle cx="370" cy="${skillCursor - 5}" r="3" fill="${t.skillDot}" />
      ${svgTextLines(safeLines, 386, skillCursor, 19, 14.5, t.skill)}`
    skillCursor += safeLines.length * 19 + 6
    return markup
  }).join('')

  const careerYs = [688, 888, 1071]
  const careerMarkup = careers.map((career, index) => {
    const careerCursor = careerYs[index] ?? careerYs[careerYs.length - 1]! + (index - careerYs.length + 1) * 190
    const details = (career.details || []).slice(0, 5).filter(Boolean)
    return `
      <rect x="350" y="${careerCursor - 28}" width="128" height="28" rx="14" fill="${t.chipFill}" stroke="${t.chipStroke}" />
      <text x="414" y="${careerCursor - 9}" font-size="13" fill="${t.chipText}" text-anchor="middle" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(career.time)}</text>
      <text x="540" y="${careerCursor}" font-size="19" font-weight="700" fill="${t.body}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(shorten(career.company, 14))}</text>
      <rect x="880" y="${careerCursor - 28}" width="80" height="28" rx="14" fill="${t.chipFill}" stroke="${t.chipStroke}" />
      <text x="920" y="${careerCursor - 9}" font-size="12" fill="${t.chipText}" text-anchor="middle" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(career.role)}</text>
      ${details.map((detail, detailIndex) => `
        <circle cx="543" cy="${careerCursor + 27 + detailIndex * 22 - 4}" r="3" fill="${t.dot}" />
        <text x="558" y="${careerCursor + 27 + detailIndex * 22}" font-size="12" fill="${t.detail}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(shorten(detail, 34))}</text>
      `).join('')}`
  }).join('')

  const basicMarkup = basicRows.map((row, index) => {
    const y = 430 + index * 40
    return `
      <text x="64" y="${y}" font-size="15" fill="${t.muted}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(row.label)}：</text>
      <text x="158" y="${y}" font-size="15" fill="${t.body}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(row.value)}</text>
      ${rule(62, y + 12, 300, y + 12)}`
  }).join('')

  const lightBackdrop = `
    <rect x="0" y="0" width="1000" height="1400" fill="url(#paper)" />
    <rect x="20" y="20" width="960" height="1360" rx="14" fill="none" stroke="#e3e6ea" stroke-width="1.5" />
    <rect x="26" y="346" width="292" height="270" rx="12" fill="#ffffff" stroke="#e5e8ec" stroke-width="1.5" />
    <rect x="26" y="690" width="292" height="168" rx="12" fill="#ffffff" stroke="#e5e8ec" stroke-width="1.5" />
    <rect x="26" y="884" width="292" height="352" rx="12" fill="#ffffff" stroke="#e5e8ec" stroke-width="1.5" />
    <rect x="338" y="250" width="632" height="316" rx="12" fill="#ffffff" stroke="#e5e8ec" stroke-width="1.5" />
    <rect x="338" y="598" width="632" height="628" rx="12" fill="#ffffff" stroke="#e5e8ec" stroke-width="1.5" />
    <circle cx="157" cy="173" r="112" fill="none" stroke="url(#gold)" stroke-width="2.5" />
  `
  const lightTimeline = `
    <line x1="508" y1="688" x2="508" y2="1130" stroke="#dfe3e8" stroke-width="2" />
    ${careerYs.map((cy) => `<circle cx="508" cy="${cy}" r="8" fill="url(#gold)" stroke="#ffffff" stroke-width="3" />`).join('')}
  `

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400" viewBox="0 0 1000 1400">
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#f4df9a" />
        <stop offset="0.5" stop-color="#c9a44c" />
        <stop offset="1" stop-color="#8c6c2e" />
      </linearGradient>
      <linearGradient id="cyan" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#9ff4ff" />
        <stop offset="0.5" stop-color="#22b6e8" />
        <stop offset="1" stop-color="#0b5f9c" />
      </linearGradient>
      <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#ffffff" />
        <stop offset="1" stop-color="#fafbfc" />
      </linearGradient>
      <clipPath id="avatarClip"><circle cx="157" cy="173" r="104" /></clipPath>
    </defs>

    ${isLight ? lightBackdrop : `${assets.template ? `<image href="${assets.template}" x="0" y="0" width="1000" height="1400" preserveAspectRatio="none" />` : ''}`}
    ${isLight ? lightTimeline : ''}

    ${avatar ? `<image href="${avatar}" x="53" y="69" width="208" height="208" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)" />` : ''}

    <text x="360" y="100" font-size="58" font-weight="700" fill="${t.title}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(name)}</text>
    <line x1="556" y1="52" x2="556" y2="116" stroke="#c9a44c" stroke-width="2" opacity="0.85" />
    <rect x="640" y="54" width="292" height="46" rx="23" fill="${t.badgeFill}" stroke="#c9a44c" stroke-width="1.5" />
    <text x="786" y="84" font-size="19" fill="${t.chipTextStrong}" text-anchor="middle" font-family="'PingFang SC','Microsoft YaHei',sans-serif">求职岗位：${escapeXml(jobTitle)}</text>
    ${svgTextLines(summaryLines, 372, 158, 27, 16.5, t.summary)}
    ${rule(360, 270, 960, 270, t.divider, 2)}

    ${icon('user', 40, 363, 28)}
    <text x="82" y="385" font-size="23" font-weight="700" fill="${t.title}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">基础信息</text>
    ${rule(62, 389, 300, 389, '#2a4a66')}
    ${basicMarkup}

    ${icon('phone', 40, 692, 28)}
    <text x="82" y="714" font-size="23" font-weight="700" fill="${t.title}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">联系方式</text>
    ${rule(62, 718, 300, 718)}
    ${icon('phone', 62, 776 + contactShift, 20, 0.9)}
    <text x="94" y="${796 + contactShift}" font-size="17" fill="${t.body}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(contact.phone)}</text>
    ${icon('mail', 62, 816 + contactShift, 20, 0.9)}
    <text x="94" y="${836 + contactShift}" font-size="16" fill="${t.body}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(contact.email)}</text>

    ${icon('layers', 40, 902 + worksTitleShift, 28)}
    <text x="82" y="${924 + worksTitleShift}" font-size="23" font-weight="700" fill="${t.title}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">作品展示</text>
    ${rule(62, 928 + worksTitleShift, 300, 928 + worksTitleShift)}
    <rect x="58" y="${986 + qrShift}" width="184" height="184" rx="22" fill="${t.qrFrame}" stroke="url(#gold)" stroke-width="3" />
    <rect x="64" y="${992 + qrShift}" width="172" height="172" rx="18" fill="none" stroke="${t.qrInner}" stroke-width="1" opacity="0.55" />
    <rect x="72" y="${1000 + qrShift}" width="156" height="156" rx="12" fill="${t.qrPaper}" />
    ${qr ? `<image href="${qr}" x="72" y="${1000 + qrShift}" width="156" height="156" preserveAspectRatio="xMidYMid meet" />` : ''}
    <rect x="52" y="1176" width="196" height="38" rx="19" fill="url(#gold)" />
    <text x="150" y="1202" font-size="15" font-weight="700" fill="${t.qrBtnText}" text-anchor="middle" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escapeXml(resume.qrLabel || '扫码查看作品集')} ›</text>

    ${icon('layers', 348, 253, 30)}
    <text x="390" y="281" font-size="28" font-weight="700" fill="${t.title}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">专业技能</text>
    ${rule(520, 271, 960, 271, t.dividerAccent, 2.5)}
    ${skillMarkup}

    ${icon('briefcase', 348, 594, 30)}
    <text x="390" y="622" font-size="28" font-weight="700" fill="${t.title}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">工作经历</text>
    ${rule(520, 609, 960, 609, t.dividerAccent, 2.5)}
    ${careerMarkup}
  </svg>`
}

async function renderResumeSet(resume: ResumePayload, theme: ResumeTheme, assets: ResumeAssets) {
  const sharp = (await import('sharp')).default
  const assetBg = theme === 'light' ? '#ffffff' : '#0a1b2c'
  const [avatar, qr] = await Promise.all([
    resumeAsset(resume.avatar || '', 220, 'cover', assetBg),
    resumeAsset(resume.qr || '', 220, 'contain', assetBg),
  ])
  const png = await sharp(Buffer.from(buildResumeSvg(resume, avatar, qr, assets, theme)))
    .png()
    .toBuffer()

  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true })
  pdf.setProperties({
    title: `${resume.name || '个人简历'} · 个人简历${theme === 'light' ? '（浅色）' : ''}`,
    subject: 'UI/UX 设计师个人简历',
    author: 'XWT',
  })
  pdf.addImage(`data:image/png;base64,${png.toString('base64')}`, 'PNG', 0, 0, 595.28, 841.89)
  return { png, pdf: Buffer.from(pdf.output('arraybuffer')) }
}

export async function generateResumeFiles() {
  const data = await readData()
  const resume = (data.resume || {}) as ResumePayload
  const [template, icons] = await Promise.all([
    resumeAssetData('/resume-elements/template.png', 1000, 1400),
    resumeIconSet(),
  ])
  const assets: ResumeAssets = { template, icons }

  const [dark, light] = await Promise.all([
    renderResumeSet(resume, 'dark', assets),
    renderResumeSet(resume, 'light', assets),
  ])

  await fs.mkdir(FILES_DIR, { recursive: true })
  await Promise.all([
    fs.writeFile(path.join(FILES_DIR, 'resume.png'), dark.png),
    fs.writeFile(path.join(FILES_DIR, 'resume.pdf'), dark.pdf),
    fs.writeFile(path.join(FILES_DIR, 'resume-light.png'), light.png),
    fs.writeFile(path.join(FILES_DIR, 'resume-light.pdf'), light.pdf),
  ])

  return {
    png: '/files/resume.png',
    pdf: '/files/resume.pdf',
    lightPng: '/files/resume-light.png',
    lightPdf: '/files/resume-light.pdf',
  }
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

    if (pathname === '/api/resume/render' && req.method === 'POST') {
      const files = await generateResumeFiles()
      return send(res, 200, { ok: true, files: Object.values(files) })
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
      if (fresh.resume) await generateResumeFiles()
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
      if (section === 'resume') syncResumeToSite(data)
      await writeData(data)
      if (section === 'resume') await generateResumeFiles()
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
      const savedName = await writeUniqueMediaFile(targetDir, name, buffer)
      await ensureWebpVariants(savedName, buffer)
      return send(res, 200, { ok: true, path: `${isPdf ? '/files' : '/images'}/${savedName}`, size: buffer.length })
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
      notifyContentReload = () => server.ws.send({ type: 'full-reload' })
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
      notifyContentReload = () => {
        const ws = (server as unknown as { ws?: { send?: (payload: unknown) => void } }).ws
        ws?.send?.({ type: 'full-reload' })
      }
    },
  }
}
