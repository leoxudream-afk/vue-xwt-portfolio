import { createHash } from 'node:crypto'
import { getStore } from '@netlify/blobs'

const STORE_NAME = 'xwt-visits-count'
const STATE_KEY = 'state'
const DEDUP_WINDOW = 8000
const MAX_VISITORS = 5000
const VISITOR_TTL = 90 * 24 * 60 * 60 * 1000

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function emptyState() {
  return {
    version: 1,
    totalVisits: 0,
    addressVisits: 0,
    qrVisits: 0,
    visitors: {},
    lastVisitAt: null,
  }
}

function normalizeSource(value) {
  const source = String(value || 'address').toLowerCase()
  return source === 'qr' || source === 'qrcode' || source === 'wechat-qr' ? 'qr' : 'address'
}

function hashVisitor(visitorId) {
  return createHash('sha256').update(`${process.env.VISITS_TOKEN || ''}|${visitorId}`).digest('hex')
}

function publicState(state) {
  const visitors = Object.values(state.visitors || {})
  return {
    totalVisits: Number(state.totalVisits) || 0,
    totalVisitors: visitors.length,
    addressVisits: Number(state.addressVisits) || 0,
    addressVisitors: visitors.filter((item) => item.sources?.address).length,
    qrVisits: Number(state.qrVisits) || 0,
    qrVisitors: visitors.filter((item) => item.sources?.qr).length,
    lastVisitAt: state.lastVisitAt || null,
  }
}

function pruneVisitors(state, now) {
  const cutoff = now - VISITOR_TTL
  let entries = Object.entries(state.visitors || {}).filter(([, item]) => {
    const seen = Date.parse(item.lastSeen || item.firstSeen || 0)
    return Number.isFinite(seen) && seen > cutoff
  })
  if (entries.length > MAX_VISITORS) {
    entries = entries
      .sort((a, b) => Date.parse(b[1].lastSeen || 0) - Date.parse(a[1].lastSeen || 0))
      .slice(0, MAX_VISITORS)
  }
  state.visitors = Object.fromEntries(entries)
}

async function mutateState(mutator) {
  const store = getStore(STORE_NAME)

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const entry = await store.getWithMetadata(STATE_KEY, { type: 'json' })
    const current = entry?.data && typeof entry.data === 'object' ? entry.data : emptyState()
    const next = structuredClone(current)
    const result = mutator(next)
    if (result === false) return current

    const options = entry?.etag ? { onlyIfMatch: entry.etag } : { onlyIfNew: true }
    const written = await store.setJSON(STATE_KEY, next, options)
    if (written.modified) return next
  }

  throw new Error('计数更新冲突，请重试')
}

export default async function handler(request) {
  try {
    if (request.method === 'GET') {
      const token = process.env.VISITS_TOKEN || ''
      if (!token) return json({ error: '线上尚未配置 VISITS_TOKEN' }, 503)
      if (request.headers.get('x-visits-token') !== token) return json({ error: '未授权' }, 401)

      const store = getStore(STORE_NAME)
      const entry = await store.getWithMetadata(STATE_KEY, { type: 'json' })
      const state = entry?.data && typeof entry.data === 'object' ? entry.data : emptyState()
      return json({
        ...publicState(state),
        source: 'online',
        generatedAt: new Date().toISOString(),
      })
    }

    if (request.method === 'POST') {
      const url = new URL(request.url)
      let payload = {}
      try {
        payload = await request.json()
      } catch {
        payload = {}
      }

      const visitorId = String(payload.visitorId || '').trim().slice(0, 128)
      if (!visitorId) return json({ ok: false, error: '缺少 visitorId' }, 400)

      const source = normalizeSource(payload.source || url.searchParams.get('src'))
      const path = String(payload.path || '/').slice(0, 200)
      const visitorKey = hashVisitor(visitorId)
      const signature = `${source}|${path}`
      const now = Date.now()
      const timestamp = new Date(now).toISOString()
      let recorded = false

      const state = await mutateState((next) => {
        const visitor = next.visitors[visitorKey] || {
          firstSeen: timestamp,
          lastSeen: timestamp,
          sources: {},
          lastSignature: '',
          lastSignatureAt: 0,
        }

        if (visitor.lastSignature === signature && now - visitor.lastSignatureAt < DEDUP_WINDOW) {
          return false
        }

        next.totalVisits = (Number(next.totalVisits) || 0) + 1
        if (source === 'qr') {
          next.qrVisits = (Number(next.qrVisits) || 0) + 1
        } else {
          next.addressVisits = (Number(next.addressVisits) || 0) + 1
        }

        visitor.lastSeen = timestamp
        visitor.lastSignature = signature
        visitor.lastSignatureAt = now
        visitor.sources = visitor.sources || {}
        visitor.sources[source] = true
        next.visitors[visitorKey] = visitor
        next.lastVisitAt = timestamp
        pruneVisitors(next, now)
        recorded = true
        return true
      })

      return json({
        ok: true,
        recorded,
        ...publicState(state),
      })
    }

    return json({ error: '不支持的请求方法' }, 405)
  } catch (error) {
    console.error('[visits-count]', error)
    return json({ error: '计数服务暂时不可用' }, 500)
  }
}
