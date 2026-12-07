<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowUpRight, ShieldCheck, FolderKanban, BookOpen, CalendarRange,
  UserRound, Image, LayoutGrid, AppWindow, Sparkles, History, Images,
  Settings2, ExternalLink, CheckCircle2,
} from '@lucide/vue'
import { useContentStore } from '../store'
import { api, type MediaFile } from '../api'

const router = useRouter()
const store = useContentStore()
const content = computed(() => store.state.content)
const media = ref<MediaFile[]>([])

const projectCount = computed(() => content.value?.galleryWorks.length || 0)
const collectionCount = computed(() => content.value?.portfolioCollections.length || 0)
const annualCount = computed(() => content.value?.annualShowcase.reduce((sum, group) => sum + group.items.length, 0) || 0)
const mediaCount = computed(() => media.value.length)

const workspaces = computed(() => [
  {
    key: 'content',
    label: '内容管理',
    desc: '项目与作品集是站点的核心内容资产',
    icon: FolderKanban,
    tone: 'primary',
    items: [
      { name: 'works', label: '项目管理', count: projectCount.value, icon: FolderKanban },
      { name: 'collections', label: '作品集', count: collectionCount.value, icon: BookOpen },
      { name: 'annual', label: '年度作品集', count: annualCount.value, icon: CalendarRange },
    ],
  },
  {
    key: 'site',
    label: '站点信息',
    desc: '维护个人档案、栏目结构与站点资源',
    icon: UserRound,
    tone: 'cyan',
    items: [
      { name: 'profile', label: '个人档案', count: (content.value?.stats.length || 0) + (content.value?.tags.length || 0), icon: UserRound },
      { name: 'assets', label: '站点资源', count: Object.keys(content.value?.siteAssets || {}).length, icon: Image },
      { name: 'categories', label: '栏目管理', count: content.value?.workCategories.length || 0, icon: LayoutGrid },
      { name: 'entries', label: '首页入口', count: content.value?.personalWorks.length || 0, icon: AppWindow },
      { name: 'strengths', label: '个人优势', count: content.value?.strengths.length || 0, icon: Sparkles },
      { name: 'career', label: '工作经历', count: content.value?.careerList.length || 0, icon: History },
    ],
  },
  {
    key: 'system',
    label: '系统',
    desc: '媒体资源与安全设置',
    icon: Settings2,
    tone: 'muted',
    items: [
      { name: 'media', label: '媒体资源', count: mediaCount.value, icon: Images },
      { name: 'settings', label: '系统设置', count: 0, icon: Settings2 },
    ],
  },
])

const recentWorks = computed(() => (content.value?.galleryWorks || []).slice(-5).reverse())

const completeness = computed(() => {
  const works = content.value?.galleryWorks || []
  if (!works.length) return 0
  const filled = works.filter((work) => work.img && work.desc && work.tags.length && work.year && work.role).length
  return Math.round((filled / works.length) * 100)
})

onMounted(async () => {
  await store.load()
  try {
    media.value = await api.getMedia()
  } catch {
    media.value = []
  }
})
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">Overview / 工作台</div>
        <h1 class="page-title">概览</h1>
        <p class="page-desc">一个入口管理项目、作品集与站点信息。所有修改实时写入数据源，刷新前台即可看到更新。</p>
      </div>
      <div class="page-actions">
        <span class="save-state"><ShieldCheck :size="13" /> 本地数据源已连接</span>
        <a class="el-button el-button--small" href="/index.html" target="_blank" rel="noopener">
          <ExternalLink :size="14" /> 查看站点
        </a>
        <button class="el-button el-button--primary el-button--small" @click="router.push({ name: 'works' })">
          管理项目 <ArrowUpRight :size="14" />
        </button>
      </div>
    </div>

    <div class="grid grid-3 metrics">
      <button class="panel metric" @click="router.push({ name: 'works' })">
        <div class="metric-top">
          <span class="metric-icon"><FolderKanban :size="18" /></span>
          <ArrowUpRight :size="15" class="metric-arrow" />
        </div>
        <div class="metric-value mono">{{ projectCount }}<small>件</small></div>
        <div class="metric-label">项目作品</div>
        <div class="metric-foot">点击前往项目管理</div>
      </button>
      <button class="panel metric" @click="router.push({ name: 'collections' })">
        <div class="metric-top">
          <span class="metric-icon"><BookOpen :size="18" /></span>
          <ArrowUpRight :size="15" class="metric-arrow" />
        </div>
        <div class="metric-value mono">{{ collectionCount }}<small>套</small></div>
        <div class="metric-label">作品集</div>
        <div class="metric-foot">{{ content?.portfolioCollections.reduce((sum, item) => sum + item.media.length, 0) || 0 }} 项媒体素材</div>
      </button>
      <button class="panel metric" @click="router.push({ name: 'media' })">
        <div class="metric-top">
          <span class="metric-icon"><Images :size="18" /></span>
          <ArrowUpRight :size="15" class="metric-arrow" />
        </div>
        <div class="metric-value mono">{{ mediaCount }}<small>个</small></div>
        <div class="metric-label">媒体资源</div>
        <div class="metric-foot">图片 / 视频 / PDF 文件</div>
      </button>
    </div>

    <div class="section-label">
      <span>功能入口</span>
      <span class="mono">MODULES</span>
    </div>

    <div class="workspace-grid">
      <section
        v-for="space in workspaces"
        :key="space.key"
        class="panel workspace"
        :class="`tone-${space.tone}`"
      >
        <div class="workspace-head">
          <span class="workspace-icon"><component :is="space.icon" :size="18" /></span>
          <div>
            <h2>{{ space.label }}</h2>
            <p>{{ space.desc }}</p>
          </div>
        </div>
        <div class="workspace-items">
          <button
            v-for="item in space.items"
            :key="item.name"
            class="workspace-item"
            @click="router.push({ name: item.name })"
          >
            <component :is="item.icon" :size="15" />
            <span>{{ item.label }}</span>
            <b v-if="item.count" class="mono">{{ item.count }}</b>
            <ArrowUpRight :size="13" class="item-arrow" />
          </button>
        </div>
      </section>
    </div>

    <div class="grid grid-2 bottom">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">最近项目</h2>
            <p class="panel-subtitle">按数据顺序倒序展示</p>
          </div>
          <button class="text-btn" @click="router.push({ name: 'works' })">全部 <ArrowUpRight :size="13" /></button>
        </div>
        <div class="panel-body recent">
          <div v-for="work in recentWorks" :key="work.id" class="recent-row">
            <img class="thumb" :src="work.img" :alt="work.title" />
            <div class="recent-main">
              <strong class="truncate">{{ work.title }}</strong>
              <small class="truncate">{{ work.org }} · {{ work.role }}</small>
            </div>
            <span class="chip mono">{{ work.year }}</span>
          </div>
          <div v-if="!recentWorks.length" class="empty">暂无项目</div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">内容健康度</h2>
            <p class="panel-subtitle">项目资料完整度</p>
          </div>
          <span class="chip chip-accent mono">{{ completeness }}%</span>
        </div>
        <div class="panel-body">
          <div class="health-label">
            <span>已填写完整字段的项目</span>
            <strong class="mono">{{ completeness }}%</strong>
          </div>
          <div class="progress"><span :style="{ width: `${completeness}%` }" /></div>
          <p class="health-hint">统计包含封面、描述、标签、年份与角色字段均已填写的项目。</p>
          <div class="fact-row"><span>作品栏目</span><code class="mono">{{ content?.workCategories.length || 0 }} 个</code></div>
          <div class="fact-row"><span>首页入口</span><code class="mono">{{ content?.personalWorks.length || 0 }} 个</code></div>
          <div class="fact-row"><span>最近保存</span><code class="mono">{{ store.state.lastSaved || '暂无修改' }}</code></div>
          <div class="fact-row"><span>数据源</span><code class="mono">portfolio.json</code></div>
          <div class="health-ok"><CheckCircle2 :size="14" /> 数据仅存储在本地项目文件中</div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.metrics { align-items: stretch; }

.metric {
  display: block;
  width: 100%;
  padding: 20px;
  text-align: left;
  color: var(--text);
  transition: border-color 0.18s, transform 0.18s;
}
.metric:hover { border-color: var(--accent-line); transform: translateY(-3px); }
.metric-top { display: flex; align-items: center; justify-content: space-between; }
.metric-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--accent-line);
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent);
}
.metric-arrow { color: var(--faint); }
.metric:hover .metric-arrow { color: var(--accent); }
.metric-value { margin-top: 18px; font-size: 34px; font-weight: 600; letter-spacing: -0.05em; color: #fff; line-height: 1; }
.metric-value small { margin-left: 5px; color: var(--muted); font-size: 12px; font-weight: 400; }
.metric-label { margin-top: 10px; font-size: 13px; font-weight: 600; }
.metric-foot { margin-top: 4px; color: var(--faint); font-size: 11px; }

.section-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 13px;
  font-weight: 600;
}
.section-label span:last-child { color: var(--faint); font-size: 10px; letter-spacing: 0.14em; }

.workspace-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: start; }
.workspace { padding: 0; }
.workspace-head { display: flex; align-items: flex-start; gap: 12px; padding: 20px; border-bottom: 1px solid var(--line); }
.workspace-icon { display: grid; place-items: center; width: 38px; height: 38px; flex: none; border: 1px solid var(--accent-line); border-radius: 10px; background: var(--accent-soft); color: var(--accent); }
.workspace.tone-cyan .workspace-icon { border-color: rgba(61, 226, 255, 0.32); background: var(--cyan-soft); color: var(--cyan); }
.workspace.tone-muted .workspace-icon { border-color: var(--line-strong); background: var(--panel-3); color: var(--muted); }
.workspace-head h2 { margin: 0; font-size: 14px; font-weight: 600; }
.workspace-head p { margin: 5px 0 0; color: var(--muted); font-size: 11px; line-height: 1.5; }
.workspace-items { padding: 8px; }
.workspace-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  text-align: left;
  transition: background 0.16s, color 0.16s;
}
.workspace-item:hover { background: var(--panel-2); color: var(--text); }
.workspace-item > svg:first-child { color: var(--faint); }
.workspace-item:hover > svg:first-child { color: var(--accent); }
.workspace-item span { flex: 1; }
.workspace-item b { color: var(--text); font-size: 12px; font-weight: 500; }
.item-arrow { color: var(--faint); opacity: 0; transition: opacity 0.16s; }
.workspace-item:hover .item-arrow { opacity: 1; color: var(--accent); }

.bottom { align-items: start; }
.recent { padding: 6px 20px 14px; }
.recent-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.recent-row:last-child { border-bottom: 0; }
.recent-main { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
.recent-main strong { font-size: 12px; font-weight: 500; }
.recent-main small { color: var(--faint); font-size: 11px; }
.text-btn { display: inline-flex; align-items: center; gap: 4px; padding: 4px; border: 0; background: transparent; color: var(--accent); font-size: 12px; }

.health-label { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--muted); font-size: 12px; }
.health-label strong { color: var(--accent); }
.progress { height: 6px; margin: 12px 0; overflow: hidden; border-radius: 99px; background: var(--panel-3); }
.progress span { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #8fbf00, var(--accent)); transition: width 0.4s ease; }
.health-hint { margin: 0 0 16px; color: var(--faint); font-size: 11px; line-height: 1.6; }
.fact-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 12px; }
.fact-row code { color: var(--text); font-size: 11px; }
.health-ok { display: flex; align-items: center; gap: 7px; margin-top: 14px; color: var(--success); font-size: 11px; }

@media (max-width: 1180px) {
  .workspace-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .workspace-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
