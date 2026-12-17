<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowUpRight, ChevronRight, ShieldCheck, FolderKanban, Layers3, CalendarRange,
  UserRound, Image, LayoutGrid, AppWindow, Sparkles, History, Images,
  Settings2, ExternalLink, CheckCircle2, AlertCircle, Plus, Trophy, Bell, Search, CircleHelp,
  Zap, HardDrive, CircleDot, Activity, Eye, QrCode,
} from '@lucide/vue'
import { useContentStore } from '../store'
import { api, type MediaFile, type VisitCounts } from '../api'

const router = useRouter()
const store = useContentStore()
const content = computed(() => store.state.content)
const media = ref<MediaFile[]>([])
const visitCounts = ref<VisitCounts | null>(null)

function formatVisitTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${month}/${day} ${hour}:${minute}`
}

const visitSourceText = computed(() => {
  if (visitCounts.value?.source === 'online') return '线上实时数据'
  if (visitCounts.value?.source === 'local') return '本地数据（线上未连接）'
  return '等待数据'
})

const visitCards = computed(() => [
  {
    label: '总访客',
    value: visitCounts.value?.totalVisitors || 0,
    foot: '按匿名访客去重',
    icon: UserRound,
    tone: 'green',
  },
  {
    label: '总访问量',
    value: visitCounts.value?.totalVisits || 0,
    foot: '页面浏览累计次数',
    icon: Eye,
    tone: 'blue',
  },
  {
    label: '地址访问',
    value: visitCounts.value?.addressVisits || 0,
    foot: `访客 ${visitCounts.value?.addressVisitors || 0} · 直接打开链接`,
    icon: ExternalLink,
    tone: 'purple',
  },
  {
    label: '二维码访问',
    value: visitCounts.value?.qrVisits || 0,
    foot: `访客 ${visitCounts.value?.qrVisitors || 0} · 扫码进入`,
    icon: QrCode,
    tone: 'amber',
  },
])

const projectCount = computed(() => content.value?.galleryWorks.length || 0)
const collectionCount = computed(() => content.value?.portfolioCollections.length || 0)
const annualCount = computed(() => content.value?.annualShowcase.reduce((sum, group) => sum + group.items.length, 0) || 0)
const mediaCount = computed(() => media.value.length)
const mediaSize = computed(() => media.value.reduce((sum, file) => sum + (file.size || 0), 0))
const mediaSizeText = computed(() => {
  const mb = mediaSize.value / 1024 / 1024
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`
})
const collectionMedia = computed(() =>
  content.value?.portfolioCollections.reduce((sum, item) => sum + item.media.length, 0) || 0,
)

const quickEntries = computed(() => [
  { label: '新建项目', icon: Plus, name: 'works', tone: 'green' },
  { label: '新建作品集', icon: Layers3, name: 'collections', tone: 'blue' },
  { label: '上传素材', icon: Image, name: 'media', tone: 'purple' },
  { label: '站点配置', icon: Settings2, name: 'settings', tone: 'amber' },
])

const contentMenu = computed(() => [
  { label: '项目管理', count: projectCount.value, name: 'works' },
  { label: '作品集', count: collectionCount.value, name: 'collections' },
  { label: '专题合集', count: annualCount.value, name: 'annual' },
])

const siteMenu = computed(() => [
  { label: '个人资源', count: content.value?.careerList.length || 0, name: 'career' },
  { label: '站点资源', count: Object.keys(content.value?.siteAssets || {}).length, name: 'assets' },
  { label: '模型素材', count: mediaCount.value, name: 'media' },
  { label: '首页配置', count: content.value?.personalWorks.length || 0, name: 'entries' },
])

const recentWorks = computed(() => (content.value?.galleryWorks || []).slice(-3).reverse())

const completeness = computed(() => {
  const works = content.value?.galleryWorks || []
  if (!works.length) return 100
  const filled = works.filter((work) => work.img && work.desc && work.tags.length && work.year && work.role).length
  return Math.round((filled / works.length) * 100)
})

function countByYear(items: { year: string }[]): number[] {
  const counts = new Map<string, number>()
  items.forEach((item) => counts.set(item.year, (counts.get(item.year) || 0) + 1))
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, count]) => count)
}

function makeWavePath(values: number[]): string {
  const raw = values.length >= 2 ? [...values] : [0, ...values, 0]
  if (raw.length < 2) raw.push(0)
  const data: number[] = []
  for (let i = 0; i < raw.length - 1; i++) {
    const current = raw[i]!
    const next = raw[i + 1]!
    data.push(current)
    for (let j = 1; j <= 3; j++) {
      const t = j / 4
      data.push(current + (next - current) * t * t * (3 - 2 * t))
    }
  }
  data.push(raw[raw.length - 1]!)
  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const range = max - min || 1
  const top = 12
  const bottom = 54
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * 200,
    y: bottom - ((v - min) / range) * (bottom - top),
  }))
  let d = `M0 60 L${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]!
    const p1 = pts[i]!
    const p2 = pts[i + 1]!
    const p3 = pts[i + 2] || p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return `${d} L200 60 Z`
}

const projectWave = computed(() => makeWavePath(countByYear(content.value?.galleryWorks || [])))
const collectionWave = computed(() =>
  makeWavePath((content.value?.annualShowcase || []).map((group) => group.items.length)),
)
const mediaWave = computed(() => {
  const counts = new Map<string, number>()
  media.value.forEach((file) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'other'
    counts.set(ext, (counts.get(ext) || 0) + 1)
  })
  return makeWavePath([...counts.values()].sort((a, b) => b - a))
})

onMounted(async () => {
  await store.load()
  try {
    media.value = await api.getMedia()
  } catch {
    media.value = []
  }
  try {
    visitCounts.value = await api.getOnlineVisitCounts()
  } catch {
    try {
      visitCounts.value = await api.getVisitSummary()
    } catch {
      visitCounts.value = null
    }
  }
})
</script>

<template>
  <div class="dash">
    <!-- 顶部欢迎区 -->
    <div class="hero-row">
      <img class="hero-3d" src="/images/admin/media-3d-cut.png" alt="" />
      <div class="hero-copy">
        <div class="hero-eyebrow"><span></span> OVERVIEW</div>
        <h1>作品集后台 · 概览</h1>
        <p>集中管理项目、作品与资源，沉淀设计成果，打造高质量作品集。</p>
      </div>
      <div class="collection-chip">
        <div class="chip-icon"><Trophy :size="16" /></div>
        <div class="chip-main">
          <strong>作品集盘点</strong>
          <span>已发布 {{ collectionCount }} 套 · 共 {{ collectionMedia }} 项素材</span>
        </div>
        <button class="chip-open" @click="router.push({ name: 'collections' })">打开站台 <ArrowUpRight :size="13" /></button>
      </div>
    </div>

    <!-- 渐变统计卡 -->
    <div class="stat-row">
      <button class="stat-card green" @click="router.push({ name: 'works' })">
        <div class="stat-inner">
          <span class="stat-icon"><FolderKanban :size="18" /></span>
          <div class="stat-num mono">{{ projectCount }}<small>个</small></div>
          <div class="stat-name">项目总数</div>
          <div class="stat-foot">已创建的项目数量</div>
        </div>
        <svg class="stat-wave" viewBox="0 0 200 60" preserveAspectRatio="none"><path :d="projectWave" /></svg>
      </button>
      <button class="stat-card blue" @click="router.push({ name: 'collections' })">
        <div class="stat-inner">
          <span class="stat-icon"><Layers3 :size="18" /></span>
          <div class="stat-num mono">{{ collectionCount }}<small>套</small></div>
          <div class="stat-name">作品集</div>
          <div class="stat-foot">主题作品集 / 案例集</div>
        </div>
        <svg class="stat-wave" viewBox="0 0 200 60" preserveAspectRatio="none"><path :d="collectionWave" /></svg>
      </button>
      <button class="stat-card purple" @click="router.push({ name: 'media' })">
        <div class="stat-inner">
          <span class="stat-icon"><Images :size="18" /></span>
          <div class="stat-num mono">{{ mediaCount }}<small>个</small></div>
          <div class="stat-name">媒体资源</div>
          <div class="stat-foot">图片 / 视频 / PDF 素材</div>
        </div>
        <svg class="stat-wave" viewBox="0 0 200 60" preserveAspectRatio="none"><path :d="mediaWave" /></svg>
      </button>
    </div>

    <!-- 访问统计：只展示线上数量，不做明细穿透 -->
    <section class="dash-panel visit-panel">
      <div class="panel-heading between">
        <span><Activity :size="15" /> 访问统计</span>
        <span class="visit-source">{{ visitSourceText }}</span>
      </div>
      <div class="visit-grid">
        <div
          v-for="card in visitCards"
          :key="card.label"
          class="visit-card"
          :class="card.tone"
        >
          <span class="visit-icon"><component :is="card.icon" :size="16" /></span>
          <span class="visit-copy">
            <strong class="mono">{{ card.value }}</strong>
            <b>{{ card.label }}</b>
            <small>{{ card.foot }}</small>
          </span>
        </div>
      </div>
      <div class="visit-foot">
        <span>仅统计数量，不保存访问明细</span>
        <span v-if="visitCounts?.lastVisitAt">最近访问 {{ formatVisitTime(visitCounts.lastVisitAt) }}</span>
      </div>
    </section>

    <!-- 四个功能块 -->
    <div class="module-grid">
      <section class="dash-panel quick-panel">
        <div class="panel-heading"><Zap :size="15" /> 快捷入口</div>
        <div class="quick-list">
          <button v-for="item in quickEntries" :key="item.label" class="quick-item" @click="router.push({ name: item.name })">
            <span class="quick-icon" :class="item.tone"><component :is="item.icon" :size="18" /></span>
            <small>{{ item.label }}</small>
          </button>
        </div>
      </section>

      <section class="dash-panel">
        <div class="panel-heading"><FolderKanban :size="15" /> 内容管理</div>
        <div class="menu-list">
          <button v-for="item in contentMenu" :key="item.label" class="menu-row" @click="router.push({ name: item.name })">
            <span>{{ item.label }}</span>
            <b class="mono">{{ item.count }}</b>
            <ChevronRight :size="14" />
          </button>
        </div>
      </section>

      <section class="dash-panel">
        <div class="panel-heading"><LayoutGrid :size="15" /> 站点数据</div>
        <div class="menu-list">
          <button v-for="item in siteMenu" :key="item.label" class="menu-row" @click="router.push({ name: item.name })">
            <span>{{ item.label }}</span>
            <b class="mono">{{ item.count }}</b>
            <ChevronRight :size="14" />
          </button>
        </div>
      </section>

      <section class="dash-panel status-panel">
        <div class="panel-heading"><ShieldCheck :size="15" /> 系统状态</div>
        <div class="status-item">
          <div class="status-name">媒体资源 <span class="mono">{{ mediaCount }} 个 · {{ mediaSizeText }}</span></div>
          <div class="status-bar"><span style="width: 100%" /></div>
        </div>
        <div class="status-item">
          <div class="status-name">站点运行 <span class="status-ok"><CircleDot :size="11" /> 正常运行</span></div>
          <div class="status-bar ok"><span style="width: 100%" /></div>
        </div>
      </section>
    </div>

    <!-- 底部：最近项目 + 完成度 -->
    <div class="bottom-grid">
      <section class="dash-panel recent-panel">
        <div class="panel-heading between">
          <span><History :size="15" /> 最近项目</span>
          <button class="text-link" @click="router.push({ name: 'works' })">查看全部 <ArrowUpRight :size="13" /></button>
        </div>
        <div class="recent-list">
          <button v-for="work in recentWorks" :key="work.id" class="recent-row" @click="router.push({ name: 'works' })">
            <img :src="work.img" :alt="work.title" class="recent-thumb" />
            <div class="recent-info">
              <strong class="truncate">{{ work.title }}</strong>
              <small class="truncate">{{ work.org }} · {{ work.role }}</small>
            </div>
            <span class="year-chip mono">{{ work.year }}</span>
          </button>
          <div v-if="!recentWorks.length" class="empty-recent">暂无项目</div>
        </div>
      </section>

      <section class="dash-panel health-panel">
        <div class="panel-heading"><CheckCircle2 :size="15" /> 内容完成度</div>
        <div class="health-body">
          <div class="ring" :style="{ '--p': `${completeness}%` }">
            <div class="ring-inner"><strong class="mono">{{ completeness }}%</strong><small>内容完成度</small></div>
          </div>
          <div class="health-right">
            <div class="health-status">
              <template v-if="completeness === 100">
                <CheckCircle2 :size="14" /> <span>所有项目资料已完善</span>
              </template>
              <template v-else>
                <AlertCircle :size="14" /> <span>还有 {{ 100 - completeness }}% 资料待完善</span>
              </template>
            </div>
            <div class="health-bar"><span :style="{ width: `${completeness}%` }" /></div>
            <div class="health-checks">
              <span><CheckCircle2 :size="12" /> 项目资料</span>
              <span><CheckCircle2 :size="12" /> 作品集</span>
              <span><CheckCircle2 :size="12" /> 站点素材</span>
              <span><CheckCircle2 :size="12" /> 站点配置</span>
            </div>
          </div>
        </div>
        <img class="health-wave" src="/images/admin/wave-green-cut.png" alt="" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 20px; padding-bottom: 40px; position: relative; }
.dash::before {
  content: '';
  position: fixed;
  right: -80px;
  bottom: -80px;
  width: 500px;
  height: 300px;
  background: url('/images/admin/wave-green-cut.png') center/contain no-repeat;
  opacity: 0.22;
  pointer-events: none;
  z-index: 0;
}

/* Hero */
.hero-row { display: flex; align-items: center; gap: 24px; position: relative; min-height: 230px; }
.hero-copy { flex: 1; z-index: 1; }
.hero-eyebrow { display: flex; align-items: center; gap: 8px; color: var(--accent); font-family: var(--mono); font-size: 10px; font-weight: 600; letter-spacing: 0.16em; }
.hero-eyebrow span { width: 8px; height: 2px; background: var(--accent); }
.hero-copy h1 { margin: 12px 0 8px; font-size: clamp(24px, 2.4vw, 34px); font-weight: 700; letter-spacing: -0.03em; }
.hero-copy p { margin: 0; color: var(--muted); font-size: 13px; }
.hero-3d {
  position: absolute;
  right: 340px;
  top: 50%;
  transform: translateY(-50%);
  width: 320px;
  max-height: 230px;
  object-fit: contain;
  pointer-events: none;
  z-index: 1;
  opacity: 0.95;
  filter: drop-shadow(0 0 50px rgba(57, 255, 130, 0.28))
          drop-shadow(0 18px 34px rgba(0, 0, 0, 0.65));
}
.collection-chip {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 300px;
  flex: none;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--panel);
  backdrop-filter: blur(10px);
  z-index: 1;
}
.chip-icon { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border-radius: 9px; background: rgba(255, 200, 50, 0.15); color: #ffc832; }
.chip-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.chip-main strong { font-size: 12px; }
.chip-main span { color: var(--faint); font-size: 10px; }
.chip-open { display: flex; align-items: center; gap: 4px; padding: 6px 9px; border: 1px solid var(--accent-line); border-radius: 7px; background: var(--accent-soft); color: var(--accent); font-size: 10px; white-space: nowrap; }
.chip-open:hover { background: var(--accent); color: var(--accent-fg); }

/* Stats */
.stat-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.stat-card {
  position: relative;
  overflow: hidden;
  min-height: 140px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
  text-align: left;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}
.stat-card:hover { transform: translateY(-3px); box-shadow: 0 12px 30px rgba(0, 0, 0, 0.3); }
.stat-card.green { background: linear-gradient(135deg, #06341e 0%, #0a2318 60%, #0b1a16 100%); }
.stat-card.blue { background: linear-gradient(135deg, #062a4a 0%, #0a1d35 60%, #0b1628 100%); }
.stat-card.purple { background: linear-gradient(135deg, #2a0a48 0%, #1a0b2e 60%, #120a20 100%); }
.stat-inner { position: relative; z-index: 1; padding: 18px 20px; }
.stat-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 9px; background: rgba(255, 255, 255, 0.08); color: #fff; }
.green .stat-icon { color: #5dff9f; }
.blue .stat-icon { color: #5db8ff; }
.purple .stat-icon { color: #c47dff; }
.stat-num { margin-top: 14px; font-size: 30px; font-weight: 700; color: #fff; line-height: 1; }
.stat-num small { margin-left: 4px; font-size: 12px; font-weight: 400; color: rgba(255, 255, 255, 0.6); }
.stat-name { margin-top: 6px; font-size: 13px; font-weight: 600; color: #fff; }
.stat-foot { margin-top: 3px; color: rgba(255, 255, 255, 0.45); font-size: 10px; }
.stat-wave { position: absolute; right: 0; bottom: 0; width: 70%; height: 70%; opacity: 0.5; }
.green .stat-wave path { fill: #2ee86a; opacity: 0.42; }
.blue .stat-wave path { fill: #3aa8ff; opacity: 0.42; }
.purple .stat-wave path { fill: #b45cff; opacity: 0.42; }
.green { box-shadow: inset 0 1px 0 rgba(120, 255, 170, 0.15), 0 8px 24px rgba(16, 120, 60, 0.18); }
.blue { box-shadow: inset 0 1px 0 rgba(120, 200, 255, 0.15), 0 8px 24px rgba(16, 80, 160, 0.18); }
.purple { box-shadow: inset 0 1px 0 rgba(200, 150, 255, 0.15), 0 8px 24px rgba(100, 30, 160, 0.18); }

/* Visit stats */
.visit-panel { padding: 18px; }
.visit-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.visit-card {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--panel-2);
  color: var(--text);
  text-align: left;
  transition: border-color 0.16s, transform 0.16s;
}
.visit-card:hover { transform: translateY(-2px); border-color: var(--accent-line); }
.visit-icon { display: grid; place-items: center; width: 34px; height: 34px; flex: none; border-radius: 9px; background: var(--accent-soft); color: var(--accent); }
.visit-card.blue .visit-icon { background: rgba(200, 179, 141, 0.1); color: var(--cyan); }
.visit-card.purple .visit-icon { background: rgba(196, 125, 255, 0.12); color: #c47dff; }
.visit-card.amber .visit-icon { background: rgba(255, 200, 87, 0.12); color: var(--warning); }
.visit-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.visit-copy strong { font-size: 20px; line-height: 1.1; color: var(--text); }
.visit-copy b { font-size: 12px; font-weight: 600; }
.visit-copy small { overflow: hidden; color: var(--faint); font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
.visit-chevron { flex: none; color: var(--faint); }
.visit-source { color: var(--faint); font-size: 10px; }
.visit-foot { display: flex; justify-content: space-between; gap: 12px; margin-top: 12px; color: var(--faint); font-size: 10px; }

/* Panels */
.module-grid { display: grid; grid-template-columns: 1.1fr 1fr 1fr 1.2fr; gap: 16px; }
.bottom-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; }
.dash-panel { position: relative; overflow: hidden; padding: 16px; border: 1px solid var(--line); border-radius: 14px; background: var(--panel); }
.panel-heading { display: flex; align-items: center; gap: 7px; margin-bottom: 14px; font-size: 13px; font-weight: 600; color: var(--text); }
.panel-heading svg { color: var(--accent); }
.panel-heading.between { justify-content: space-between; }

/* Quick */
.quick-list { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.quick-item { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 10px 4px; border: 0; border-radius: 10px; background: transparent; color: var(--muted); font-size: 10px; transition: background 0.16s; }
.quick-item:hover { background: var(--panel-2); }
.quick-icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 11px; color: #fff; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.25); }
.quick-icon.green { background: linear-gradient(135deg, #2fa85a, #147a3a); }
.quick-icon.blue { background: linear-gradient(135deg, #2f8fe0, #1a5fa8); }
.quick-icon.purple { background: linear-gradient(135deg, #9b59d0, #6a2fa8); }
.quick-icon.amber { background: linear-gradient(135deg, #e0a72f, #a86a1a); }

/* Menu */
.menu-list { display: flex; flex-direction: column; }
.menu-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 4px; border: 0; border-bottom: 1px solid var(--line); background: transparent; color: var(--muted); font-size: 12px; text-align: left; }
.menu-row:last-child { border-bottom: 0; }
.menu-row:hover { color: var(--text); }
.menu-row span { flex: 1; }
.menu-row b { color: var(--text); font-weight: 500; }
.menu-row svg { color: var(--faint); }

/* Status */
.status-item { margin-bottom: 14px; }
.status-item:last-child { margin-bottom: 0; }
.status-name { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 8px; font-size: 11px; color: var(--muted); }
.status-name .mono { color: var(--text); }
.status-ok { display: inline-flex; align-items: center; gap: 4px; color: var(--success); }
.status-bar { height: 5px; overflow: hidden; border-radius: 99px; background: var(--panel-3); }
.status-bar span { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #2fa85a, var(--accent)); }
.status-bar.ok span { background: var(--accent); }

/* Recent */
.text-link { display: inline-flex; align-items: center; gap: 4px; padding: 2px; border: 0; background: transparent; color: var(--accent); font-size: 11px; }
.recent-row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 9px 0; border: 0; border-bottom: 1px solid var(--line); background: transparent; color: var(--text); text-align: left; }
.recent-row:last-child { border-bottom: 0; }
.recent-row:hover .recent-info strong { color: var(--accent); }
.recent-thumb { width: 52px; height: 34px; flex: none; border-radius: 6px; object-fit: cover; }
.recent-info { display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0; }
.recent-info strong { font-size: 12px; font-weight: 500; transition: color 0.16s; }
.recent-info small { color: var(--faint); font-size: 10px; }
.year-chip { padding: 3px 8px; border: 1px solid var(--line); border-radius: 99px; color: var(--muted); font-size: 10px; }
.empty-recent { padding: 30px; color: var(--faint); text-align: center; font-size: 12px; }

/* Health */
.health-body { display: flex; align-items: center; gap: 20px; position: relative; z-index: 1; }
.ring { width: 120px; height: 120px; flex: none; border-radius: 50%; background: conic-gradient(#39ff82 var(--p), var(--panel-3) 0); display: grid; place-items: center; box-shadow: 0 0 30px rgba(57, 255, 130, 0.25); }
.ring-inner { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 88px; height: 88px; border-radius: 50%; background: var(--panel); }
.ring-inner strong { font-size: 22px; color: var(--accent); }
.ring-inner small { margin-top: 2px; color: var(--faint); font-size: 9px; }
.health-right { flex: 1; }
.health-status { display: flex; align-items: center; gap: 6px; margin-bottom: 12px; color: var(--success); font-size: 12px; }
.health-bar { height: 6px; overflow: hidden; border-radius: 99px; background: var(--panel-3); }
.health-bar span { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #2fa85a, #39ff82); box-shadow: 0 0 12px rgba(57, 255, 130, 0.5); }
.health-checks { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 14px; }
.health-checks span { display: flex; align-items: center; gap: 5px; color: var(--muted); font-size: 11px; }
.health-checks svg { color: var(--accent); }
.health-wave { position: absolute; right: -20px; bottom: -30px; width: 300px; opacity: 0.55; pointer-events: none; }

@media (max-width: 1400px) {
  .hero-3d { right: 310px; width: 260px; max-height: 190px; opacity: 0.9; }
  .hero-copy { padding-right: 260px; }
  .module-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .visit-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  .stat-row { grid-template-columns: 1fr; }
  .visit-grid { grid-template-columns: minmax(0, 1fr); }
  .collection-chip { width: 100%; }
  .hero-row { flex-direction: column; align-items: flex-start; min-height: auto; }
  .hero-copy { padding-right: 0; }
  .hero-3d { display: none; }
  .module-grid, .bottom-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
