<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Activity, ShieldCheck, Database, Download, Upload, RotateCcw, Info,
  FileJson, Server, LockKeyhole, CircleCheck, TriangleAlert, KeyRound,
  Clock, HardDrive, Boxes, CircleHelp, ArrowRight, Sparkles, ImagePlus,
  Images, Video, Search, X, Check, Wrench, RefreshCw, Stethoscope,
  FileWarning, Trash2, Gauge, LoaderCircle, CircleX,
} from '@lucide/vue'
import { api, auth, readFileAsBase64, type MediaFile } from '../api'
import { authState } from '../router'
import { useContentStore } from '../store'
import type { ContentData } from '../api'

type TabKey = 'overview' | 'data' | 'security' | 'maintenance' | 'system'

const store = useContentStore()
const router = useRouter()
const online = ref(false)
const checkedAt = ref('')
const importInput = ref<HTMLInputElement | null>(null)
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const changing = ref(false)
const activeTab = ref<TabKey>('overview')
const bgInput = ref<HTMLInputElement | null>(null)
const bgUploading = ref(false)
const loginBackground = computed(() => store.state.content?.siteAssets?.loginBackground || '')
const bgPickerOpen = ref(false)
const bgLibrary = ref<MediaFile[]>([])
const bgKeyword = ref('')
const bgTypeFilter = ref<'all' | 'image' | 'video'>('all')

const isImageFile = (path: string) => /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(path)
const isVideoFile = (path: string) => /\.(mp4|webm|mov)$/i.test(path)
const filteredBgLibrary = computed(() =>
  bgLibrary.value.filter((file) => {
    const matchType =
      bgTypeFilter.value === 'all' ||
      (bgTypeFilter.value === 'image' && isImageFile(file.path)) ||
      (bgTypeFilter.value === 'video' && isVideoFile(file.path))
    return matchType && (!bgKeyword.value || file.name.toLowerCase().includes(bgKeyword.value.toLowerCase()))
  }),
)

// ===== 系统维护 =====
interface CheckItem { label: string; status: 'ok' | 'warn' | 'error'; detail: string }
const diagnosing = ref(false)
const diagnosedAt = ref('')
const healthChecks = ref<CheckItem[]>([])
const integrityChecks = ref<CheckItem[]>([])
const mediaStats = ref({ count: 0, size: 0, images: 0, videos: 0, docs: 0 })

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

async function runDiagnosis() {
  if (diagnosing.value) return
  diagnosing.value = true
  const checks: CheckItem[] = []
  const contentStart = performance.now()
  try {
    await store.load(true)
    checks.push({ label: '内容接口', status: 'ok', detail: `响应正常 · ${Math.round(performance.now() - contentStart)}ms` })
  } catch (error) {
    checks.push({ label: '内容接口', status: 'error', detail: error instanceof Error ? error.message : '连接失败' })
  }
  try {
    await api.health()
    checks.push({ label: '健康检查接口', status: 'ok', detail: 'API 服务运行中' })
  } catch {
    checks.push({ label: '健康检查接口', status: 'error', detail: '接口不可用' })
  }
  try {
    const media = await api.getMedia()
    checks.push({ label: '媒体服务', status: 'ok', detail: `已索引 ${media.length} 个文件` })
  } catch {
    checks.push({ label: '媒体服务', status: 'error', detail: '媒体接口不可用' })
  }
  checks.push({
    label: '内容缓存',
    status: store.state.content ? 'ok' : 'warn',
    detail: store.state.content ? '已加载到内存' : '尚未加载',
  })
  healthChecks.value = checks
  diagnosedAt.value = new Date().toLocaleString('zh-CN')
  diagnosing.value = false
}

async function runIntegrityCheck() {
  const c = store.state.content
  if (!c) return ElMessage.warning('请先加载内容')
  const checks: CheckItem[] = []
  let brokenRefs = 0
  const referenced = new Set<string>()
  const collect = (path: string) => {
    if (!path) return
    referenced.add(path)
  }
  c.galleryWorks.forEach((w) => { collect(w.img); w.gallery?.forEach(collect) })
  c.annualShowcase.forEach((g) => g.items.forEach((item) => { collect(item.src); if (item.poster) collect(item.poster) }))
  c.workCategories.forEach((cat) => collect(cat.cover))
  c.personalWorks.forEach((w) => collect(w.img))
  c.strengths.forEach((s) => collect(s.img))
  c.portfolioCollections.forEach((col) => col.media.forEach((item) => collect(item.src)))
  collect(c.siteAssets.logo)
  collect(c.siteAssets.avatar)
  collect(c.siteAssets.contactQr)
  collect(c.siteAssets.heroVideo)
  collect(c.siteAssets.loginBackground || '')

  let mediaPaths: string[] = []
  try {
    mediaPaths = (await api.getMedia()).map((f) => f.path)
    const set = new Set(mediaPaths)
    brokenRefs = [...referenced].filter((p) => !set.has(p) && !p.startsWith('data:') && !p.startsWith('http')).length
  } catch {
    checks.push({ label: '媒体索引', status: 'error', detail: '无法获取媒体列表，跳过引用校验' })
  }
  checks.push({
    label: '资源引用',
    status: brokenRefs === 0 ? 'ok' : 'warn',
    detail: brokenRefs === 0 ? `${referenced.size} 个引用均有效` : `${brokenRefs} 个引用未在媒体库中找到`,
  })

  const worksMissing = c.galleryWorks.filter((w) => !w.title || !w.img || !w.year).length
  checks.push({
    label: '项目必填项',
    status: worksMissing === 0 ? 'ok' : 'warn',
    detail: worksMissing === 0 ? '全部项目信息完整' : `${worksMissing} 个项目缺少标题/封面/年份`,
  })

  const ids = c.galleryWorks.map((w) => w.id)
  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i).length
  checks.push({
    label: '项目 ID 唯一性',
    status: dupIds === 0 ? 'ok' : 'error',
    detail: dupIds === 0 ? '无重复 ID' : `发现 ${dupIds} 个重复 ID`,
  })

  const emptyCategories = c.workCategories.filter((cat) => !cat.works.length).length
  checks.push({
    label: '栏目内容',
    status: emptyCategories === 0 ? 'ok' : 'warn',
    detail: emptyCategories === 0 ? '所有栏目均已关联作品' : `${emptyCategories} 个栏目尚未关联作品`,
  })

  integrityChecks.value = checks
  ElMessage.success('完整性检查完成')
}

async function refreshMediaStats() {
  try {
    const media = await api.getMedia()
    mediaStats.value = {
      count: media.length,
      size: media.reduce((sum, f) => sum + f.size, 0),
      images: media.filter((f) => isImageFile(f.path)).length,
      videos: media.filter((f) => isVideoFile(f.path)).length,
      docs: media.filter((f) => /\.pdf$/i.test(f.path)).length,
    }
  } catch {
    ElMessage.error('媒体统计加载失败')
  }
}

async function reloadContent() {
  await store.load(true)
  ElMessage.success('内容已从服务器重新加载')
}

const modules = [
  { key: 'galleryWorks', label: '项目作品' },
  { key: 'annualShowcase', label: '年度作品集' },
  { key: 'workCategories', label: '作品栏目' },
  { key: 'careerList', label: '工作经历' },
  { key: 'stats', label: '数据亮点' },
  { key: 'tags', label: '个性标签' },
  { key: 'personalWorks', label: '首页作品入口' },
  { key: 'strengths', label: '个人优势' },
  { key: 'contactInfo', label: '联系方式' },
  { key: 'siteAssets', label: '站点资源' },
  { key: 'portfolioCollections', label: '作品集' },
]

const tabs = [
  { key: 'overview' as const, label: '运行概览', desc: '服务状态与数据模块', icon: Activity },
  { key: 'data' as const, label: '数据管理', desc: '备份、导入与恢复', icon: Database },
  { key: 'security' as const, label: '安全设置', desc: '登录密码与防护', icon: ShieldCheck },
  { key: 'maintenance' as const, label: '系统维护', desc: '诊断、检查与清理', icon: Wrench },
  { key: 'system' as const, label: '系统信息', desc: '架构与使用指南', icon: Info },
]

const passwordStrength = computed(() => {
  const value = newPassword.value
  if (!value) return { score: 0, label: '', tone: '' }
  let score = 0
  if (value.length >= 6) score++
  if (value.length >= 10) score++
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++
  if (/\d/.test(value)) score++
  if (/[^A-Za-z0-9]/.test(value)) score++
  const levels = [
    { score: 1, label: '较弱', tone: 'weak' },
    { score: 2, label: '一般', tone: 'fair' },
    { score: 3, label: '良好', tone: 'good' },
    { score: 4, label: '很强', tone: 'strong' },
    { score: 5, label: '极强', tone: 'strong' },
  ]
  return levels[Math.min(Math.max(score - 1, 0), levels.length - 1)]!
})

async function check() {
  try {
    const result = await api.health()
    online.value = result.ok
    checkedAt.value = new Date(result.time).toLocaleString('zh-CN')
  } catch {
    online.value = false
    checkedAt.value = '—'
  }
}

function exportData() {
  if (!store.state.content) return ElMessage.warning('内容尚未加载')
  const blob = new Blob([JSON.stringify(store.state.content, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `xwt-portfolio-${new Date().toISOString().slice(0, 10)}.json`
  anchor.click()
  URL.revokeObjectURL(url)
  ElMessage.success('内容数据已导出')
}

async function importData(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  let data: ContentData
  try {
    data = JSON.parse(await file.text()) as ContentData
  } catch {
    ElMessage.error('文件不是有效的 JSON 格式')
    input.value = ''
    return
  }
  const available = modules.filter((item) => item.key in data)
  if (!available.length) {
    ElMessage.warning('文件中没有可导入的数据模块')
    input.value = ''
    return
  }
  try {
    await ElMessageBox.confirm(
      `即将导入 ${available.length} 个数据模块，当前对应内容将被覆盖。建议先导出备份。`,
      '确认导入',
      { type: 'warning', confirmButtonText: '确认导入', cancelButtonText: '取消' },
    )
  } catch {
    input.value = ''
    return
  }
  try {
    let count = 0
    for (const item of available) {
      const ok = await store.save(item.key as keyof ContentData, data[item.key as keyof ContentData])
      if (!ok) throw new Error(store.state.error || `导入 ${item.label} 失败`)
      count++
    }
    ElMessage.success(`已导入 ${count} 个数据模块`)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '导入失败')
  } finally {
    input.value = ''
  }
}

async function reset() {
  try {
    await ElMessageBox.confirm('确认恢复默认内容？当前所有修改将被覆盖，建议先导出备份。', '恢复默认', {
      type: 'warning', confirmButtonText: '确认恢复', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await store.reset()
    ElMessage.success('已恢复默认内容')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '恢复失败')
  }
}

async function applyBackground(path: string) {
  const current = store.state.content?.siteAssets
  const assets = {
    logo: current?.logo ?? '',
    brandName: current?.brandName ?? '',
    brandNameImage: current?.brandNameImage ?? '',
    avatar: current?.avatar ?? '',
    contactQr: current?.contactQr ?? '',
    heroVideo: current?.heroVideo ?? '',
    heroSubtitle: current?.heroSubtitle ?? '',
    heroSubtitleImage: current?.heroSubtitleImage ?? '',
    loginBackground: path,
  }
  return store.save('siteAssets', assets)
}

async function uploadBackground(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!/^image\//i.test(file.type) && !/^video\//i.test(file.type)) {
    return ElMessage.warning('请选择图片或视频文件')
  }
  bgUploading.value = true
  try {
    const data = await readFileAsBase64(file)
    const result = await api.uploadMedia(file.name, data)
    const ok = await applyBackground(result.path)
    ok ? ElMessage.success('登录页背景已更新') : ElMessage.error(store.state.error || '保存失败')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '上传失败')
  } finally {
    bgUploading.value = false
  }
}

async function openBgPicker() {
  try {
    const all = await api.getMedia()
    bgLibrary.value = all.filter((file) => isImageFile(file.path) || isVideoFile(file.path))
    bgKeyword.value = ''
    bgTypeFilter.value = 'all'
    bgPickerOpen.value = true
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '素材库加载失败')
  }
}

async function chooseBackground(file: MediaFile) {
  const ok = await applyBackground(file.path)
  if (ok) {
    bgPickerOpen.value = false
    ElMessage.success('登录页背景已更新')
  } else ElMessage.error(store.state.error || '保存失败')
}

async function clearBackground() {
  const ok = await applyBackground('')
  ok ? ElMessage.success('已恢复默认背景') : ElMessage.error(store.state.error || '保存失败')
}

async function changePassword() {
  if (changing.value) return
  if (!currentPassword.value || !newPassword.value) return ElMessage.warning('请填写当前密码与新密码')
  if (newPassword.value.length < 6) return ElMessage.warning('新密码至少需要 6 位')
  if (newPassword.value !== confirmPassword.value) return ElMessage.warning('两次输入的新密码不一致')
  changing.value = true
  try {
    await auth.changePassword(currentPassword.value, newPassword.value)
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    await auth.logout()
    authState.verified = false
    ElMessage.success('密码已修改，请使用新密码重新登录')
    router.push({ name: 'login' })
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '修改失败')
  } finally {
    changing.value = false
  }
}

onMounted(() => {
  check()
  store.load()
  refreshMediaStats()
})
</script>

<template>
  <div class="page settings-page">
    <!-- 顶部概览 -->
    <div class="settings-hero">
      <div class="hero-glow"></div>
      <div class="hero-main">
        <div class="page-eyebrow"><span></span> SYSTEM / SETTINGS</div>
        <h1 class="page-title">系统设置</h1>
        <p class="page-desc">集中管理服务状态、数据备份与安全配置，让站点维护井然有序。</p>
      </div>
      <div class="hero-metrics">
        <div class="metric">
          <span class="metric-icon" :class="online ? 'ok' : 'off'"><Activity :size="16" /></span>
          <div><strong>{{ online ? '运行中' : '离线' }}</strong><small>内容服务</small></div>
        </div>
        <div class="metric">
          <span class="metric-icon blue"><Boxes :size="16" /></span>
          <div><strong>{{ modules.length }}</strong><small>数据模块</small></div>
        </div>
        <div class="metric">
          <span class="metric-icon purple"><ShieldCheck :size="16" /></span>
          <div><strong>受保护</strong><small>后台访问</small></div>
        </div>
      </div>
    </div>

    <!-- 页签导航 -->
    <div class="tab-bar" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="tab-item"
        :class="{ active: activeTab === tab.key }"
        role="tab"
        :aria-selected="activeTab === tab.key"
        @click="activeTab = tab.key"
      >
        <component :is="tab.icon" :size="17" />
        <span class="tab-copy"><strong>{{ tab.label }}</strong><small>{{ tab.desc }}</small></span>
      </button>
    </div>

    <!-- 运行概览 -->
    <div v-if="activeTab === 'overview'" class="tab-panel" role="tabpanel">
      <div class="section-label"><Sparkles :size="14" /> 服务状态</div>
      <section class="panel status-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">内容 API 运行情况</h2><p class="panel-subtitle">上次检查 {{ checkedAt }}</p></div>
          <span class="chip" :class="online ? 'chip-accent' : ''"><span class="dot" :class="{ off: !online }" /> {{ online ? '正常运行' : '服务离线' }}</span>
        </div>
        <div class="panel-body fact-grid">
          <div class="fact"><span class="fact-icon"><Server :size="15" /></span><div><small>接口服务</small><code class="mono">/api/content</code></div></div>
          <div class="fact"><span class="fact-icon"><HardDrive :size="15" /></span><div><small>媒体服务</small><code class="mono">/api/media</code></div></div>
          <div class="fact"><span class="fact-icon"><FileJson :size="15" /></span><div><small>数据源</small><code class="mono">portfolio.json</code></div></div>
          <div class="fact"><span class="fact-icon"><Clock :size="15" /></span><div><small>检查时间</small><code class="mono">{{ checkedAt }}</code></div></div>
        </div>
      </section>

      <div class="section-label"><Boxes :size="14" /> 数据模块</div>
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">可管理的内容模块</h2><p class="panel-subtitle">共 {{ modules.length }} 个模块，均可在左侧菜单中编辑</p></div>
        </div>
        <div class="panel-body module-grid">
          <div v-for="item in modules" :key="item.key" class="module-card">
            <span class="module-dot"></span>
            <div><strong>{{ item.label }}</strong><code class="mono">{{ item.key }}</code></div>
          </div>
        </div>
      </section>
    </div>

    <!-- 数据管理 -->
    <div v-else-if="activeTab === 'data'" class="tab-panel" role="tabpanel">
      <div class="section-label"><Database :size="14" /> 备份与恢复</div>
      <div class="data-grid">
        <section class="panel action-card">
          <div class="action-head">
            <span class="action-icon green"><Download :size="20" /></span>
            <div><h2 class="panel-title">导出内容</h2><p class="panel-subtitle">将全部数据下载为 JSON 备份文件</p></div>
          </div>
          <div class="action-body">
            <p>建议在批量修改或更新内容前先导出备份，以便出现问题时快速恢复。</p>
            <button class="el-button el-button--primary el-button--small" @click="exportData"><Download :size="14" /> 导出 JSON</button>
          </div>
        </section>

        <section class="panel action-card">
          <div class="action-head">
            <span class="action-icon blue"><Upload :size="20" /></span>
            <div><h2 class="panel-title">导入内容</h2><p class="panel-subtitle">从 JSON 备份文件恢复数据</p></div>
          </div>
          <div class="action-body">
            <p>导入会覆盖对应的数据模块，操作前会二次确认。请选择本系统导出的备份文件。</p>
            <button class="el-button el-button--small" @click="importInput?.click()"><Upload :size="14" /> 选择文件</button>
            <input ref="importInput" type="file" accept="application/json,.json" hidden @change="importData" />
          </div>
        </section>
      </div>

      <section class="panel danger-card">
        <div class="danger-head">
          <span class="action-icon red"><TriangleAlert :size="20" /></span>
          <div><h2 class="panel-title">危险操作</h2><p class="panel-subtitle">以下操作不可撤销，请谨慎执行</p></div>
        </div>
        <div class="danger-body">
          <div><strong>恢复默认内容</strong><small>将所有模块重置为初始示例数据，当前修改将全部丢失。</small></div>
          <button class="el-button el-button--small danger-btn" @click="reset"><RotateCcw :size="14" /> 恢复默认</button>
        </div>
      </section>
    </div>

    <!-- 安全设置 -->
    <div v-else-if="activeTab === 'security'" class="tab-panel" role="tabpanel">
      <div class="section-label"><LockKeyhole :size="14" /> 登录密码</div>
      <section class="panel security-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">修改后台登录密码</h2><p class="panel-subtitle">修改成功后将自动退出，请使用新密码重新登录</p></div>
          <span class="secure-badge"><ShieldCheck :size="14" /> 已启用密码保护</span>
        </div>
        <div class="panel-body password-form">
          <div class="field">
            <label class="field-label">当前密码</label>
            <el-input v-model="currentPassword" type="password" show-password placeholder="请输入当前密码" />
          </div>
          <div class="field">
            <label class="field-label">新密码</label>
            <el-input v-model="newPassword" type="password" show-password placeholder="至少 6 位" />
            <div v-if="newPassword" class="strength">
              <div class="strength-bars">
                <span v-for="i in 5" :key="i" :class="{ on: i <= passwordStrength.score, [passwordStrength.tone]: i <= passwordStrength.score }"></span>
              </div>
              <small :class="passwordStrength.tone">强度：{{ passwordStrength.label }}</small>
            </div>
          </div>
          <div class="field">
            <label class="field-label">确认新密码</label>
            <el-input v-model="confirmPassword" type="password" show-password placeholder="再次输入新密码" @keydown.enter="changePassword" />
            <small v-if="confirmPassword && confirmPassword !== newPassword" class="mismatch">两次输入不一致</small>
          </div>
          <button class="el-button el-button--primary el-button--small change-btn" :disabled="changing" @click="changePassword">
            <KeyRound :size="14" /> {{ changing ? '修改中…' : '修改密码' }}
          </button>
        </div>
      </section>

      <div class="section-label"><ImagePlus :size="14" /> 登录页背景</div>
      <section class="panel bg-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">自定义登录背景</h2><p class="panel-subtitle">支持图片或视频，选择或上传后登录页立即生效</p></div>
          <button v-if="loginBackground" class="el-button el-button--small" @click="clearBackground">恢复默认</button>
        </div>
        <div class="panel-body bg-body">
          <div class="bg-preview" :style="loginBackground && !isVideoFile(loginBackground) ? { backgroundImage: `url(${loginBackground})` } : {}">
            <video v-if="loginBackground && isVideoFile(loginBackground)" :src="loginBackground" class="bg-video" autoplay muted loop playsinline />
            <div v-if="!loginBackground" class="bg-placeholder"><ImagePlus :size="22" /><span>当前使用默认渐变背景</span></div>
          </div>
          <div class="bg-actions">
            <p>可从站点已有素材中选择图片或视频，也可直接上传新文件。建议使用 1920×1080 以上的横版素材，系统会自动裁切适配。</p>
            <div class="bg-buttons">
              <button class="el-button el-button--primary el-button--small" @click="openBgPicker"><Images :size="14" /> 从站点选择</button>
              <button class="el-button el-button--small" :disabled="bgUploading" @click="bgInput?.click()">
                <Upload :size="14" /> {{ bgUploading ? '上传中…' : '上传新文件' }}
              </button>
            </div>
            <input ref="bgInput" type="file" accept="image/*,video/*" hidden @change="uploadBackground" />
          </div>
        </div>
      </section>

      <section class="panel tips-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">安全建议</h2><p class="panel-subtitle">保护后台免受未授权访问</p></div>
        </div>
        <div class="panel-body tips-grid">
          <div class="tip"><CircleCheck :size="16" /><span>使用至少 8 位、包含大小写字母与数字的密码</span></div>
          <div class="tip"><CircleCheck :size="16" /><span>避免在公共设备上勾选「记住登录状态」</span></div>
          <div class="tip"><CircleCheck :size="16" /><span>定期导出内容备份，防止误操作丢失数据</span></div>
          <div class="tip"><CircleCheck :size="16" /><span>公网部署时务必配置 HTTPS 与访问控制</span></div>
        </div>
      </section>
    </div>

    <!-- 系统维护 -->
    <div v-else-if="activeTab === 'maintenance'" class="tab-panel" role="tabpanel">
      <div class="section-label"><Stethoscope :size="14" /> 服务健康诊断</div>
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">一键诊断</h2><p class="panel-subtitle">{{ diagnosedAt ? `上次诊断 ${diagnosedAt}` : '检查内容接口、媒体服务与缓存状态' }}</p></div>
          <button class="el-button el-button--primary el-button--small" :disabled="diagnosing" @click="runDiagnosis">
            <LoaderCircle v-if="diagnosing" :size="14" class="spin" />
            <Stethoscope v-else :size="14" />
            {{ diagnosing ? '诊断中…' : '开始诊断' }}
          </button>
        </div>
        <div v-if="healthChecks.length" class="panel-body check-list">
          <div v-for="item in healthChecks" :key="item.label" class="check-row" :class="item.status">
            <component :is="item.status === 'ok' ? CircleCheck : item.status === 'warn' ? TriangleAlert : CircleX" :size="16" />
            <strong>{{ item.label }}</strong>
            <span>{{ item.detail }}</span>
            <span class="status-tag">{{ item.status === 'ok' ? '正常' : item.status === 'warn' ? '注意' : '异常' }}</span>
          </div>
        </div>
        <div v-else class="panel-body empty-hint">点击「开始诊断」检查系统服务状态</div>
      </section>

      <div class="section-label"><FileWarning :size="14" /> 数据完整性检查</div>
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">内容校验</h2><p class="panel-subtitle">扫描资源引用、必填项与数据一致性</p></div>
          <button class="el-button el-button--small" @click="runIntegrityCheck"><FileWarning :size="14" /> 运行检查</button>
        </div>
        <div v-if="integrityChecks.length" class="panel-body check-list">
          <div v-for="item in integrityChecks" :key="item.label" class="check-row" :class="item.status">
            <component :is="item.status === 'ok' ? CircleCheck : item.status === 'warn' ? TriangleAlert : CircleX" :size="16" />
            <strong>{{ item.label }}</strong>
            <span>{{ item.detail }}</span>
            <span class="status-tag">{{ item.status === 'ok' ? '通过' : item.status === 'warn' ? '注意' : '异常' }}</span>
          </div>
        </div>
        <div v-else class="panel-body empty-hint">点击「运行检查」扫描内容数据</div>
      </section>

      <div class="section-label"><HardDrive :size="14" /> 存储与缓存</div>
      <div class="maint-grid">
        <section class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">媒体存储</h2><p class="panel-subtitle">站点资源文件统计</p></div>
            <button class="icon-btn" title="刷新统计" @click="refreshMediaStats"><RefreshCw :size="14" /></button>
          </div>
          <div class="panel-body storage-body">
            <div class="storage-total"><strong class="mono">{{ formatSize(mediaStats.size) }}</strong><small>{{ mediaStats.count }} 个文件</small></div>
            <div class="storage-bar">
              <span v-if="mediaStats.images" class="img" :style="{ flex: mediaStats.images }" />
              <span v-if="mediaStats.videos" class="vid" :style="{ flex: mediaStats.videos }" />
              <span v-if="mediaStats.docs" class="doc" :style="{ flex: mediaStats.docs }" />
            </div>
            <div class="storage-legend">
              <span><i class="img"></i> 图片 {{ mediaStats.images }}</span>
              <span><i class="vid"></i> 视频 {{ mediaStats.videos }}</span>
              <span><i class="doc"></i> 文档 {{ mediaStats.docs }}</span>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">缓存管理</h2><p class="panel-subtitle">内容在浏览器中缓存，可手动重新加载</p></div>
          </div>
          <div class="panel-body cache-body">
            <div class="cache-status"><span class="dot" :class="{ off: !store.state.content }"></span>{{ store.state.content ? '内容已缓存' : '缓存为空' }}</div>
            <p>当其他管理员修改了内容，或数据未及时更新时，可强制从服务器重新加载。</p>
            <button class="el-button el-button--small" @click="reloadContent"><RefreshCw :size="14" /> 强制重新加载</button>
          </div>
        </section>
      </div>
    </div>

    <!-- 系统信息 -->
    <div v-else-if="activeTab === 'system'" class="tab-panel" role="tabpanel">
      <div class="section-label"><Server :size="14" /> 系统架构</div>
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">前台与后台如何协同</h2><p class="panel-subtitle">数据流转与存储方式</p></div>
        </div>
        <div class="panel-body arch-list">
          <div class="arch-row"><span class="arch-tag">前台</span><code class="mono">index.html</code><span>Vue 3 静态作品集</span><ArrowRight :size="14" /></div>
          <div class="arch-row"><span class="arch-tag">后台</span><code class="mono">admin.html</code><span>Vue 3 + Element Plus</span><ArrowRight :size="14" /></div>
          <div class="arch-row"><span class="arch-tag">接口</span><code class="mono">Vite Middleware</code><span>RESTful JSON API</span><ArrowRight :size="14" /></div>
          <div class="arch-row"><span class="arch-tag">存储</span><code class="mono">portfolio.json</code><span>原子写入 · 文件持久化</span><CircleCheck :size="14" class="ok-icon" /></div>
        </div>
        <div class="panel-body">
          <p class="note"><Info :size="13" /> 当前 API 运行于 Vite 开发 / 预览服务中。若部署为纯静态托管，需将接口层迁移至独立 Node 服务或云函数。</p>
        </div>
      </section>

      <div class="section-label"><CircleHelp :size="14" /> 使用指南</div>
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">推荐的内容维护流程</h2><p class="panel-subtitle">按步骤操作，确保数据准确展示</p></div>
        </div>
        <div class="panel-body steps">
          <div class="step"><span class="step-num">01</span><div><strong>上传资源</strong><p>在「媒体资源」上传图片，复制生成的路径。</p></div></div>
          <div class="step"><span class="step-num">02</span><div><strong>编辑内容</strong><p>在对应模块新增或修改数据，填写上一步复制的路径。</p></div></div>
          <div class="step"><span class="step-num">03</span><div><strong>保存并验证</strong><p>保存后打开「查看站点」刷新，确认前台展示正常。</p></div></div>
          <div class="step"><span class="step-num">04</span><div><strong>定期备份</strong><p>在「数据管理」导出 JSON 备份，避免误操作丢失内容。</p></div></div>
        </div>
      </section>

      <div class="footer-note"><ShieldCheck :size="15" /> 所有数据仅存储在本地项目文件中，不会上传到任何外部服务。</div>
    </div>

    <!-- 登录背景素材选择 -->
    <el-dialog v-model="bgPickerOpen" title="从站点选择登录背景" width="min(920px, 94vw)" top="6vh" destroy-on-close>
      <div class="picker-toolbar">
        <div class="search-box">
          <Search :size="14" />
          <input v-model="bgKeyword" placeholder="搜索文件名…" />
          <button v-if="bgKeyword" @click="bgKeyword = ''"><X :size="13" /></button>
        </div>
        <div class="picker-filters">
          <button :class="{ active: bgTypeFilter === 'all' }" @click="bgTypeFilter = 'all'">全部</button>
          <button :class="{ active: bgTypeFilter === 'image' }" @click="bgTypeFilter = 'image'"><ImagePlus :size="13" /> 图片</button>
          <button :class="{ active: bgTypeFilter === 'video' }" @click="bgTypeFilter = 'video'"><Video :size="13" /> 视频</button>
        </div>
      </div>
      <div class="picker-grid">
        <button
          v-for="file in filteredBgLibrary"
          :key="file.path"
          class="picker-card"
          :class="{ active: file.path === loginBackground }"
          @click="chooseBackground(file)"
        >
          <span class="picker-media">
            <video v-if="isVideoFile(file.path)" :src="file.path" muted class="picker-visual" />
            <img v-else :src="file.path" :alt="file.name" class="picker-visual" />
            <span v-if="file.path === loginBackground" class="picker-check"><Check :size="13" /></span>
            <span v-if="isVideoFile(file.path)" class="picker-video-badge"><Video :size="12" /> 视频</span>
          </span>
          <span class="picker-name truncate">{{ file.name }}</span>
        </button>
        <div v-if="!filteredBgLibrary.length" class="picker-empty">暂无匹配的图片或视频</div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.dot { display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--success); box-shadow: 0 0 8px var(--success); }
.dot.off { background: var(--danger); box-shadow: 0 0 8px var(--danger); }

/* Hero */
.settings-hero {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding: 28px 30px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: linear-gradient(135deg, #06281c 0%, #0a1a18 55%, var(--panel) 100%);
  overflow: hidden;
}
.hero-glow {
  position: absolute;
  right: 12%;
  top: -60%;
  width: 360px;
  height: 360px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(57, 255, 130, 0.16), transparent 70%);
  pointer-events: none;
}
.hero-main { position: relative; z-index: 1; }
.page-eyebrow { display: flex; align-items: center; gap: 8px; color: var(--accent); font-family: var(--mono); font-size: 10px; font-weight: 600; letter-spacing: 0.16em; }
.page-eyebrow span { width: 8px; height: 2px; background: var(--accent); }
.settings-hero .page-title { margin: 12px 0 8px; font-size: clamp(26px, 2.6vw, 36px); font-weight: 700; letter-spacing: -0.03em; }
.settings-hero .page-desc { max-width: 520px; color: var(--muted); font-size: 13px; line-height: 1.6; }
.hero-metrics { position: relative; z-index: 1; display: flex; gap: 12px; flex: none; }
.metric { display: flex; align-items: center; gap: 10px; min-width: 118px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 11px; background: rgba(0, 0, 0, 0.22); }
.metric-icon { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: 8px; background: var(--accent-soft); color: var(--accent); }
.metric-icon.ok { color: #5dff9f; background: rgba(93, 255, 159, 0.12); }
.metric-icon.off { color: var(--danger); background: rgba(255, 100, 112, 0.12); }
.metric-icon.blue { color: #5db8ff; background: rgba(93, 184, 255, 0.12); }
.metric-icon.purple { color: #c47dff; background: rgba(196, 125, 255, 0.12); }
.metric div { display: flex; flex-direction: column; gap: 2px; }
.metric strong { font-size: 13px; }
.metric small { color: var(--faint); font-size: 10px; }

/* Tabs */
.tab-bar { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; padding: 6px; border: 1px solid var(--line); border-radius: 14px; background: var(--panel); }
.tab-item { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--muted); text-align: left; cursor: pointer; transition: background 0.18s, border-color 0.18s, color 0.18s; }
.tab-item:hover { background: var(--panel-2); color: var(--text); }
.tab-item.active { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }
.tab-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.tab-copy strong { font-size: 13px; font-weight: 600; }
.tab-copy small { color: var(--faint); font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Panel shared */
.tab-panel { display: flex; flex-direction: column; gap: 14px; }
.section-label { display: flex; align-items: center; gap: 7px; margin-top: 4px; color: var(--accent); font-size: 11px; font-weight: 600; letter-spacing: 0.08em; }
.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 20px; border-bottom: 1px solid var(--line); }
.panel-title { font-size: 14px; font-weight: 600; }
.panel-subtitle { margin-top: 4px; color: var(--faint); font-size: 11px; }
.panel-body { padding: 18px 20px; }
.chip { display: inline-flex; align-items: center; gap: 4px; padding: 5px 10px; border: 1px solid var(--line); border-radius: 99px; color: var(--muted); font-size: 11px; white-space: nowrap; }
.chip-accent { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }

/* Overview */
.fact-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.fact { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel-2); }
.fact-icon { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: 8px; background: var(--panel-3); color: var(--accent); }
.fact div { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.fact small { color: var(--faint); font-size: 10px; }
.fact code { color: var(--text); font-size: 11px; }
.module-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.module-card { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-2); }
.module-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--accent); box-shadow: 0 0 8px var(--accent); }
.module-card div { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.module-card strong { font-size: 12px; font-weight: 500; }
.module-card code { color: var(--faint); font-size: 10px; overflow: hidden; text-overflow: ellipsis; }

/* Data */
.data-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.action-head { display: flex; align-items: center; gap: 14px; padding: 18px 20px; border-bottom: 1px solid var(--line); }
.action-icon { display: grid; place-items: center; width: 42px; height: 42px; flex: none; border-radius: 11px; }
.action-icon.green { background: rgba(57, 255, 130, 0.12); color: #5dff9f; }
.action-icon.blue { background: rgba(93, 184, 255, 0.12); color: #5db8ff; }
.action-icon.red { background: rgba(255, 100, 112, 0.12); color: var(--danger); }
.action-body { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; padding: 18px 20px; }
.action-body p { margin: 0; color: var(--muted); font-size: 12px; line-height: 1.7; }
.danger-card { border-color: rgba(255, 100, 112, 0.25); }
.danger-head { display: flex; align-items: center; gap: 14px; padding: 18px 20px; border-bottom: 1px solid rgba(255, 100, 112, 0.18); background: rgba(255, 100, 112, 0.03); }
.danger-body { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 18px 20px; }
.danger-body div { display: flex; flex-direction: column; gap: 5px; }
.danger-body strong { font-size: 13px; }
.danger-body small { color: var(--faint); font-size: 11px; }
.danger-btn { border-color: rgba(255, 100, 112, 0.4); color: var(--danger); }
.danger-btn:hover { background: rgba(255, 100, 112, 0.1); }

/* Security */
.secure-badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border: 1px solid var(--accent-line); border-radius: 99px; background: var(--accent-soft); color: var(--accent); font-size: 11px; }
.password-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) auto; gap: 16px; align-items: start; }
.field { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.field-label { color: var(--muted); font-size: 11px; }
.strength { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.strength-bars { display: flex; gap: 3px; flex: 1; }
.strength-bars span { height: 3px; flex: 1; border-radius: 99px; background: var(--panel-3); }
.strength-bars span.on.weak { background: var(--danger); }
.strength-bars span.on.fair { background: #f5a623; }
.strength-bars span.on.good { background: #5db8ff; }
.strength-bars span.on.strong { background: var(--accent); }
.strength small { font-size: 10px; white-space: nowrap; }
.strength small.weak { color: var(--danger); }
.strength small.fair { color: #f5a623; }
.strength small.good { color: #5db8ff; }
.strength small.strong { color: var(--accent); }
.mismatch { color: var(--danger); font-size: 10px; }
.change-btn { height: 32px; margin-top: 24px; white-space: nowrap; }
.bg-body { display: grid; grid-template-columns: 1.3fr 1fr; gap: 18px; align-items: center; }
.bg-preview { position: relative; aspect-ratio: 16 / 9; border: 1px solid var(--line); border-radius: 10px; background-size: cover; background-position: center; overflow: hidden; }
.bg-placeholder { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #06281c, #0a1a18); color: var(--faint); font-size: 11px; }
.bg-video { width: 100%; height: 100%; object-fit: cover; }
.bg-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.bg-actions p { margin: 0; color: var(--muted); font-size: 11px; line-height: 1.7; }
.bg-buttons { display: flex; gap: 8px; flex-wrap: wrap; }

.picker-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.search-box { display: flex; align-items: center; gap: 8px; width: 240px; height: 34px; padding: 0 10px; border: 1px solid var(--line); border-radius: 8px; color: var(--faint); }
.search-box input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text); font-size: 12px; }
.search-box button { display: grid; place-items: center; border: 0; background: transparent; color: var(--faint); }
.picker-filters { display: flex; gap: 6px; }
.picker-filters button { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); font-size: 11px; cursor: pointer; }
.picker-filters button.active { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }
.picker-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; max-height: 56vh; overflow-y: auto; }
.picker-card { overflow: hidden; padding: 0; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-2); text-align: left; cursor: pointer; }
.picker-card:hover, .picker-card.active { border-color: var(--accent); }
.picker-media { position: relative; display: block; aspect-ratio: 16 / 10; overflow: hidden; background: var(--panel-3); }
.picker-visual { width: 100%; height: 100%; object-fit: cover; }
.picker-check { position: absolute; top: 6px; right: 6px; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--accent); color: #081000; }
.picker-video-badge { position: absolute; bottom: 6px; left: 6px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 6px; border-radius: 5px; background: rgba(0, 0, 0, 0.7); color: #fff; font-size: 9px; }
.picker-name { display: block; padding: 7px 9px; color: var(--text); font-size: 11px; }
.picker-empty { grid-column: 1 / -1; padding: 40px; color: var(--faint); text-align: center; font-size: 12px; }
/* Maintenance */
.check-list { display: flex; flex-direction: column; gap: 6px; }
.check-row { display: grid; grid-template-columns: 18px 110px 1fr auto; align-items: center; gap: 10px; padding: 11px 13px; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-2); font-size: 11px; }
.check-row strong { font-weight: 600; }
.check-row > span:nth-child(3) { color: var(--muted); }
.check-row.ok > svg { color: var(--accent); }
.check-row.warn > svg { color: #f5a623; }
.check-row.error > svg { color: var(--danger); }
.status-tag { padding: 3px 8px; border-radius: 99px; background: var(--panel-3); color: var(--faint); font-size: 10px; }
.check-row.ok .status-tag { background: var(--accent-soft); color: var(--accent); }
.check-row.warn .status-tag { background: rgba(245, 166, 35, 0.12); color: #f5a623; }
.check-row.error .status-tag { background: rgba(255, 100, 112, 0.12); color: var(--danger); }
.maint-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.icon-btn { display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); cursor: pointer; }
.icon-btn:hover { border-color: var(--accent-line); color: var(--accent); }
.storage-body { display: flex; flex-direction: column; gap: 14px; }
.storage-total { display: flex; align-items: baseline; gap: 8px; }
.storage-total strong { font-size: 24px; font-weight: 700; }
.storage-total small { color: var(--faint); font-size: 11px; }
.storage-bar { display: flex; height: 8px; border-radius: 99px; overflow: hidden; background: var(--panel-3); }
.storage-bar span.img { background: var(--accent); }
.storage-bar span.vid { background: #5db8ff; }
.storage-bar span.doc { background: #c47dff; }
.storage-legend { display: flex; gap: 14px; flex-wrap: wrap; }
.storage-legend span { display: inline-flex; align-items: center; gap: 5px; color: var(--muted); font-size: 10px; }
.storage-legend i { width: 7px; height: 7px; border-radius: 50%; }
.storage-legend i.img { background: var(--accent); }
.storage-legend i.vid { background: #5db8ff; }
.storage-legend i.doc { background: #c47dff; }
.cache-body { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.cache-status { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid var(--line); border-radius: 7px; color: var(--muted); font-size: 11px; }
.cache-body p { margin: 0; color: var(--faint); font-size: 11px; line-height: 1.6; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.tips-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.tip { display: flex; align-items: center; gap: 9px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-2); color: var(--muted); font-size: 11px; }
.tip svg { flex: none; color: var(--accent); }

/* System */
.arch-list { display: flex; flex-direction: column; gap: 4px; }
.arch-row { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--line); font-size: 12px; color: var(--muted); }
.arch-row:last-child { border-bottom: 0; }
.arch-row code { min-width: 150px; color: var(--text); font-size: 11px; }
.arch-row span:last-of-type { flex: 1; }
.arch-row svg { color: var(--faint); }
.arch-row .ok-icon { color: var(--accent); }
.arch-tag { min-width: 44px; padding: 4px 8px; border: 1px solid var(--accent-line); border-radius: 5px; background: var(--accent-soft); color: var(--accent); font-size: 10px; text-align: center; }
.note { display: flex; gap: 8px; margin: 0; padding: 12px 14px; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-2); color: var(--faint); font-size: 11px; line-height: 1.6; }
.note svg { flex: none; margin-top: 2px; }
.steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.step { display: flex; gap: 10px; }
.step-num { display: grid; place-items: center; width: 26px; height: 26px; flex: none; border: 1px solid var(--accent-line); border-radius: 7px; background: var(--accent-soft); color: var(--accent); font-family: var(--mono); font-size: 10px; font-weight: 600; }
.step strong { font-size: 12px; }
.step p { margin: 5px 0 0; color: var(--muted); font-size: 11px; line-height: 1.6; }
.footer-note { display: flex; align-items: center; gap: 8px; padding: 14px 18px; border: 1px solid var(--line); border-radius: 11px; background: var(--panel); color: var(--muted); font-size: 11px; }
.footer-note svg { color: var(--accent); }

@media (max-width: 1200px) {
  .settings-hero { flex-direction: column; align-items: stretch; }
  .module-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  .tab-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fact-grid, .data-grid, .tips-grid, .bg-body, .maint-grid { grid-template-columns: minmax(0, 1fr); }
  .password-form { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .check-row { grid-template-columns: 18px 1fr auto; }
  .check-row > span:nth-child(3) { grid-column: 2 / 4; }
}
@media (max-width: 620px) {
  .hero-metrics { flex-wrap: wrap; }
  .metric { flex: 1 1 45%; }
  .tab-bar { grid-template-columns: minmax(0, 1fr); }
  .module-grid, .password-form, .steps { grid-template-columns: minmax(0, 1fr); }
  .change-btn { margin-top: 0; }
  .danger-body { flex-direction: column; align-items: stretch; }
}
</style>
