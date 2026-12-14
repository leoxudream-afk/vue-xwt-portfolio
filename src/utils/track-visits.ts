export type VisitSource = 'address' | 'qr'

interface VisitPayload {
  visitorId: string
  source: VisitSource
  path: string
  categoryId: string
  referrer: string
  userAgent: string
  language: string
  screen: string
}

const VISITOR_KEY = 'xwt_visitor_id'
let lastSignature = ''

function createVisitorId() {
  const random = globalThis.crypto?.randomUUID?.()
  return random || `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function getVisitorId() {
  try {
    const stored = localStorage.getItem(VISITOR_KEY)
    if (stored) return stored
    const id = createVisitorId()
    localStorage.setItem(VISITOR_KEY, id)
    return id
  } catch {
    return createVisitorId()
  }
}

function detectSource(): VisitSource {
  const params = new URLSearchParams(window.location.search)
  const value = (params.get('src') || params.get('utm_source') || '').toLowerCase()
  return value === 'qr' || value === 'qrcode' || value === 'wechat-qr' ? 'qr' : 'address'
}

function routeInfo() {
  const path = `${window.location.pathname}${window.location.hash}` || '/'
  const match = window.location.hash.match(/^#\/works\/([a-z0-9-]+)$/)
  return { path, categoryId: match?.[1] || '' }
}

export function trackVisit() {
  const source = detectSource()
  const { path, categoryId } = routeInfo()
  const signature = `${source}|${path}`
  if (signature === lastSignature) return
  lastSignature = signature

  const payload: VisitPayload = {
    visitorId: getVisitorId(),
    source,
    path,
    categoryId,
    referrer: document.referrer,
    userAgent: navigator.userAgent,
    language: navigator.language,
    screen: `${window.screen.width}x${window.screen.height}`,
  }
  const body = JSON.stringify(payload)

  try {
    if (navigator.sendBeacon) {
      const sent = navigator.sendBeacon('/api/visits', new Blob([body], { type: 'application/json' }))
      if (sent) return
    }
    void fetch('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {})
  } catch {
    // 统计失败不影响页面访问
  }
}
