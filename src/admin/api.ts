export interface Work {
  id: number
  title: string
  img: string
  gallery?: string[]
  tags: string[]
  year: string
  role: string
  org: string
  desc: string
  context?: string
  challenge?: string
  decisions: string[]
  outcome?: string
  roleDetail?: string
  link?: string
  visible?: boolean
  storyVisible?: boolean
}

export interface AnnualItem {
  type: 'image' | 'video'
  src: string
  title: string
  desc: string
  poster?: string
  /** 由项目按年份自动归纳生成，对应 galleryWorks 的 id */
  workId?: number
}

export interface AnnualGroup {
  year: string
  label: string
  note: string
  items: AnnualItem[]
}

export interface Category {
  id: string
  no: string
  badge: string
  title: string
  titleEn: string
  slogan: string
  intro: string
  cover: string
  works: number[]
  capabilities: string[]
  visible?: boolean
}

export interface Career {
  time: string
  company: string
  role: string
  desc: string
}

export interface Stat {
  num: number
  unit: string
  label: string
}

export interface PersonalWork {
  id: string
  category: string
  tag: string
  title: string
  desc: string
  img: string
  featured?: boolean
}

export interface Strength {
  id: string
  tag: string
  title: string
  details: string[]
  img: string
  wide: boolean
}

export interface ContactInfo {
  phone: string
  wechat: string
  email: string
}

export interface SiteAssets {
  logo: string
  avatar: string
  contactQr: string
  heroVideo: string
  brandName: string
  brandNameImage: string
  heroSubtitle: string
  heroSubtitleImage: string
  loginBackground?: string
}

export interface CollectionMedia {
  type: 'image' | 'video' | 'pdf'
  src: string
  title: string
  desc?: string
  poster?: string
}

export interface PortfolioCollection {
  id: string
  title: string
  titleEn: string
  subtitle: string
  cover: string
  year: string
  role: string
  tags: string[]
  description: string
  media: CollectionMedia[]
  visible?: boolean
}

export interface ResumeInfoRow {
  label: string
  value: string
}

export interface ResumeCareer {
  time: string
  company: string
  role: string
  details: string[]
}

export interface ResumeData {
  name: string
  jobTitle: string
  avatar: string
  qr: string
  qrLabel: string
  summary: string
  basicInfo: ResumeInfoRow[]
  contact: { phone: string; email: string }
  skills: string[]
  careers: ResumeCareer[]
}

export interface ContentData {
  galleryWorks: Work[]
  annualShowcase: AnnualGroup[]
  workCategories: Category[]
  careerList: Career[]
  stats: Stat[]
  tags: string[]
  personalWorks: PersonalWork[]
  strengths: Strength[]
  contactInfo: ContactInfo
  siteAssets: SiteAssets
  portfolioCollections: PortfolioCollection[]
  resume: ResumeData
}

export interface MediaFile {
  name: string
  path: string
  size: number
  modified: string
}

export interface VisitCounts {
  totalVisits: number
  totalVisitors: number
  addressVisits: number
  addressVisitors: number
  qrVisits: number
  qrVisitors: number
  lastVisitAt: string | null
  source?: 'online' | 'local'
  generatedAt?: string
}

export interface VisitSummary extends VisitCounts {
  todayVisits: number
  todayVisitors: number
  address: { visits: number; visitors: number }
  qr: { visits: number; visitors: number }
  daily: { date: string; visits: number }[]
  routes: { route: string; visits: number }[]
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      credentials: 'same-origin',
      ...options,
      headers: options.body
        ? { 'Content-Type': 'application/json', ...(options.headers || {}) }
        : options.headers,
    })
  } catch {
    throw new Error('无法连接到内容服务，请确认开发服务器正在运行')
  }
  const payload = await response.json().catch(() => ({ error: '响应解析失败' }))
  if (response.status === 401 && !path.startsWith('/auth/')) {
    window.location.replace('/admin.html#/login')
    throw new Error('登录已过期，请重新登录')
  }
  if (!response.ok) throw new Error(payload.error || `请求失败 (${response.status})`)
  return payload as T
}

export const api = {
  health: () => request<{ ok: boolean; time: string }>('/health'),
  getContent: () => request<ContentData>('/content'),
  saveSection: <K extends keyof ContentData>(section: K, value: ContentData[K]) =>
    request<{ ok: boolean; savedAt: string }>(`/content/${section}`, {
      method: 'PUT',
      body: JSON.stringify({ value }),
    }),
  resetContent: () => request<{ ok: boolean }>('/content/reset', { method: 'POST' }),
  regenerateCollectionPdfs: () => request<{ ok: boolean; generated: number; files: string[] }>('/collections/pdf', { method: 'POST' }),
  renderResumeFiles: () => request<{ ok: boolean; files: string[] }>('/resume/render', { method: 'POST' }),
  getOnlineVisitCounts: () => request<VisitCounts>('/visits/online'),
  getVisitSummary: () => request<VisitSummary>('/visits/summary'),
  getMedia: () => request<MediaFile[]>('/media'),
  uploadMedia: (name: string, data: string) =>
    request<{ ok: boolean; path: string }>('/media/upload', {
      method: 'POST',
      body: JSON.stringify({ name, data }),
    }),
  deleteMedia: (filePath: string) =>
    request<{ ok: boolean }>(`/media?path=${encodeURIComponent(filePath)}`, { method: 'DELETE' }),
}

export const auth = {
  status: () => request<{ required: boolean; isDefault: boolean; loginBackground: string }>('/auth/status'),
  session: () => request<{ authenticated: boolean }>('/auth/session'),
  login: (password: string, remember: boolean) =>
    request<{ ok: boolean }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password, remember }),
    }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  changePassword: (current: string, next: string) =>
    request<{ ok: boolean }>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ current, next }),
    }),
}

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}
