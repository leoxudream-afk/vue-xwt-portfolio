<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Plus, X, Database, Tags, Phone, MessageCircle, Mail, Save,
  BarChart3, Eye, Info, ArrowRight, Sparkles, ContactRound,
} from '@lucide/vue'
import { useContentStore } from '../store'
import type { Stat } from '../api'

type TabKey = 'stats' | 'tags' | 'contact'

const store = useContentStore()
const router = useRouter()
const content = computed(() => store.state.content)

const statsDraft = ref<Stat[]>([])
const tagsDraft = ref<string[]>([])
const newTag = ref('')
const contactDraft = reactive({ phone: '', wechat: '', email: '' })
const activeTab = ref<TabKey>('stats')

const tabs = [
  { key: 'stats' as const, label: '数据亮点', desc: '首页统计数字', icon: BarChart3 },
  { key: 'tags' as const, label: '个性标签', desc: '身份标签管理', icon: Tags },
  { key: 'contact' as const, label: '联系方式', desc: '联系信息配置', icon: ContactRound },
]

const filledStats = computed(() => statsDraft.value.filter((s) => s.label.trim() || s.num).length)
const unitOptions = computed(() => [...new Set(statsDraft.value.map((s) => s.unit).filter(Boolean))])
const contactFilled = computed(() => [contactDraft.phone, contactDraft.wechat, contactDraft.email].filter(Boolean).length)

// 工作年限由个人简历同步，此处只读展示
function isSyncedStat(stat: Stat) {
  return stat.label.includes('设计经验') || stat.label.includes('工作经验')
}

function resetDrafts() {
  statsDraft.value = JSON.parse(JSON.stringify(content.value?.stats || []))
  tagsDraft.value = [...(content.value?.tags || [])]
  Object.assign(contactDraft, content.value?.contactInfo || { phone: '', wechat: '', email: '' })
}

watch(() => store.state.content, resetDrafts)

async function saveStats() {
  const ok = await store.save('stats', statsDraft.value)
  ok ? ElMessage.success('数据亮点已保存') : ElMessage.error(store.state.error || '保存失败')
}

async function saveTags() {
  const ok = await store.save('tags', tagsDraft.value)
  ok ? ElMessage.success('个性标签已保存') : ElMessage.error(store.state.error || '保存失败')
}

async function saveContact() {
  // 电话与邮箱来自个人简历同步，此处只保存微信号，保留其当前值
  const ok = await store.save('contactInfo', {
    phone: contactDraft.phone,
    email: contactDraft.email,
    wechat: contactDraft.wechat,
  })
  ok ? ElMessage.success('微信号已保存') : ElMessage.error(store.state.error || '保存失败')
}

function addTag() {
  const value = newTag.value.trim()
  if (!value) return
  if (tagsDraft.value.includes(value)) return ElMessage.warning('标签已存在')
  tagsDraft.value.push(value)
  newTag.value = ''
}

onMounted(async () => {
  await store.load()
  resetDrafts()
})
</script>

<template>
  <div class="page profile-page">
    <!-- 顶部概览 -->
    <div class="profile-hero">
      <div class="hero-glow"></div>
      <div class="hero-main">
        <div class="page-eyebrow"><span></span> SITE INFO / PROFILE</div>
        <h1 class="page-title">个人档案</h1>
        <p class="page-desc">管理首页关于我板块的数据亮点、身份标签与联系方式，实时预览前台展示效果。</p>
      </div>
      <div class="hero-metrics">
        <div class="metric">
          <span class="metric-icon green"><BarChart3 :size="16" /></span>
          <div><strong>{{ filledStats }}</strong><small>数据亮点</small></div>
        </div>
        <div class="metric">
          <span class="metric-icon blue"><Tags :size="16" /></span>
          <div><strong>{{ tagsDraft.length }}</strong><small>身份标签</small></div>
        </div>
        <div class="metric">
          <span class="metric-icon purple"><ContactRound :size="16" /></span>
          <div><strong>{{ contactFilled }}/3</strong><small>联系方式</small></div>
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

    <!-- 数据亮点 -->
    <div v-if="activeTab === 'stats'" class="tab-panel" role="tabpanel">
      <section class="panel editor-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">编辑数据亮点</h2><p class="panel-subtitle">首页关于我区域展示的统计数字</p></div>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveStats">
            <Save :size="14" /> 保存
          </button>
        </div>
        <div class="panel-body">
          <div class="stat-rows">
            <div
              v-for="(stat, index) in statsDraft"
              :key="index"
              class="stat-row"
              :class="{ 'stat-synced': isSyncedStat(stat) }"
            >
              <span class="row-index mono">{{ String(index + 1).padStart(2, '0') }}</span>
              <div class="field narrow">
                <label class="field-label">数值</label>
                <el-input v-model.number="stat.num" type="number" :disabled="isSyncedStat(stat)" />
              </div>
              <div class="field narrow">
                <label class="field-label">单位</label>
                <el-select v-model="stat.unit" filterable allow-create default-first-option placeholder="年+" class="full-width" :disabled="isSyncedStat(stat)">
                  <el-option v-for="unit in unitOptions" :key="unit" :label="unit" :value="unit" />
                </el-select>
              </div>
              <div class="field grow">
                <label class="field-label">说明</label>
                <el-input v-model="stat.label" placeholder="UI/UX设计经验" :disabled="isSyncedStat(stat)" />
              </div>
              <span v-if="isSyncedStat(stat)" class="sync-chip" title="来自个人简历的工作年限">同步</span>
              <button v-else class="remove" title="删除" @click="statsDraft.splice(index, 1)"><X :size="16" /></button>
            </div>
            <div v-if="!statsDraft.length" class="empty-hint">暂无数据亮点，点击下方按钮添加</div>
          </div>
          <p class="synced-hint"><Info :size="13" /> 标记「同步」的项来自个人简历，请在简历页修改工作年限。</p>
          <button class="add-row" @click="statsDraft.push({ num: 0, unit: '', label: '' })">
            <Plus :size="15" /> 添加数据亮点
          </button>
        </div>
      </section>

      <section class="panel preview-panel">
        <div class="panel-head">
          <div><h2 class="panel-title"><Eye :size="14" class="inline-icon" /> 前台效果预览</h2><p class="panel-subtitle">数据保存后首页将展示为如下样式</p></div>
        </div>
        <div class="panel-body stat-preview">
          <div v-for="(stat, index) in statsDraft" :key="'p' + index" class="preview-stat">
            <strong class="mono">{{ stat.num }}<small>{{ stat.unit }}</small></strong>
            <span>{{ stat.label || '未填写说明' }}</span>
          </div>
          <div v-if="!statsDraft.length" class="empty-hint">添加数据后可预览效果</div>
        </div>
      </section>
    </div>

    <!-- 个性标签 -->
    <div v-else-if="activeTab === 'tags'" class="tab-panel" role="tabpanel">
      <section class="panel editor-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">编辑个性标签</h2><p class="panel-subtitle">首页关于我区域展示的身份标签</p></div>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveTags">
            <Save :size="14" /> 保存
          </button>
        </div>
        <div class="panel-body">
          <div class="tags">
            <span v-for="(tag, index) in tagsDraft" :key="tag" class="tag">
              {{ tag }}
              <button :aria-label="`删除 ${tag}`" @click="tagsDraft.splice(index, 1)"><X :size="12" /></button>
            </span>
            <span v-if="!tagsDraft.length" class="faint">暂无标签</span>
          </div>
          <div class="tag-add">
            <el-input v-model="newTag" placeholder="输入新标签，按回车添加" @keydown.enter="addTag" />
            <button class="el-button el-button--small" @click="addTag"><Plus :size="14" /> 添加</button>
          </div>
        </div>
      </section>

      <section class="panel preview-panel">
        <div class="panel-head">
          <div><h2 class="panel-title"><Eye :size="14" class="inline-icon" /> 前台效果预览</h2><p class="panel-subtitle">标签将以胶囊形式展示</p></div>
        </div>
        <div class="panel-body tag-preview">
          <span v-for="tag in tagsDraft" :key="tag" class="preview-tag">{{ tag }}</span>
          <span v-if="!tagsDraft.length" class="empty-hint">添加标签后可预览效果</span>
        </div>
      </section>
    </div>

    <!-- 联系方式 -->
    <div v-else class="tab-panel" role="tabpanel">
      <section class="panel editor-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">联系方式</h2><p class="panel-subtitle">首页联系板块展示的信息</p></div>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveContact">
            <Save :size="14" /> 保存微信
          </button>
        </div>
        <div class="panel-body contact-grid">
          <div class="field">
            <label class="field-label"><Phone :size="13" /> 手机号 <span class="sync-inline">来自个人简历</span></label>
            <el-input :model-value="contactDraft.phone" readonly class="readonly-input" />
          </div>
          <div class="field">
            <label class="field-label"><MessageCircle :size="13" /> 微信号</label>
            <el-input v-model="contactDraft.wechat" placeholder="微信号" />
          </div>
          <div class="field">
            <label class="field-label"><Mail :size="13" /> 邮箱 <span class="sync-inline">来自个人简历</span></label>
            <el-input :model-value="contactDraft.email" readonly class="readonly-input" />
          </div>
        </div>
        <p class="synced-hint contact-hint"><Info :size="13" /> 手机号与邮箱由个人简历同步，只在此处维护微信号。</p>
      </section>

      <section class="panel preview-panel">
        <div class="panel-head">
          <div><h2 class="panel-title"><Eye :size="14" class="inline-icon" /> 前台效果预览</h2><p class="panel-subtitle">联系方式卡片展示样式</p></div>
        </div>
        <div class="panel-body contact-preview">
          <div class="contact-item"><span class="contact-icon"><Phone :size="15" /></span><div><small>手机号</small><strong>{{ contactDraft.phone || '未填写' }}</strong></div></div>
          <div class="contact-item"><span class="contact-icon"><MessageCircle :size="15" /></span><div><small>微信号</small><strong>{{ contactDraft.wechat || '未填写' }}</strong></div></div>
          <div class="contact-item"><span class="contact-icon"><Mail :size="15" /></span><div><small>邮箱</small><strong>{{ contactDraft.email || '未填写' }}</strong></div></div>
        </div>
      </section>

      <button class="asset-link" @click="router.push({ name: 'assets' })">
        <Info :size="15" />
        <span>联系二维码属于站点资源，可前往「站点资源」页面上传替换。</span>
        <ArrowRight :size="14" />
      </button>
    </div>

    <div class="info-note"><Database :size="15" /> 各模块分别保存到 <code class="mono">stats</code>、<code class="mono">tags</code>、<code class="mono">contactInfo</code> 数据节点，互不影响。</div>
  </div>
</template>

<style scoped>
/* Hero */
.profile-hero {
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
.profile-hero .page-title { margin: 12px 0 8px; font-size: clamp(26px, 2.6vw, 36px); font-weight: 700; letter-spacing: -0.03em; }
.profile-hero .page-desc { max-width: 560px; color: var(--muted); font-size: 13px; line-height: 1.6; }
.hero-metrics { position: relative; z-index: 1; display: flex; gap: 12px; flex: none; }
.metric { display: flex; align-items: center; gap: 10px; min-width: 112px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 11px; background: rgba(0, 0, 0, 0.22); }
.metric-icon { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: 8px; }
.metric-icon.green { background: rgba(57, 255, 130, 0.12); color: #5dff9f; }
.metric-icon.blue { background: rgba(93, 184, 255, 0.12); color: #5db8ff; }
.metric-icon.purple { background: rgba(196, 125, 255, 0.12); color: #c47dff; }
.metric div { display: flex; flex-direction: column; gap: 2px; }
.metric strong { font-size: 14px; }
.metric small { color: var(--faint); font-size: 10px; }

/* Tabs */
.tab-bar { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding: 6px; border: 1px solid var(--line); border-radius: 14px; background: var(--panel); }
.tab-item { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--muted); text-align: left; cursor: pointer; transition: background 0.18s, border-color 0.18s, color 0.18s; }
.tab-item:hover { background: var(--panel-2); color: var(--text); }
.tab-item.active { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }
.tab-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.tab-copy strong { font-size: 13px; font-weight: 600; }
.tab-copy small { color: var(--faint); font-size: 10px; }

/* Panels */
.tab-panel { display: flex; flex-direction: column; gap: 14px; }
.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 20px; border-bottom: 1px solid var(--line); }
.panel-title { display: flex; align-items: center; gap: 7px; font-size: 14px; font-weight: 600; }
.panel-subtitle { margin-top: 4px; color: var(--faint); font-size: 11px; }
.panel-body { padding: 18px 20px; }
.inline-icon { color: var(--accent); }

/* Stats editor */
.stat-rows { display: flex; flex-direction: column; gap: 10px; }
.stat-row { display: flex; align-items: flex-end; gap: 12px; }
.row-index { align-self: center; color: var(--faint); font-size: 11px; }
.field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.field.narrow { width: 130px; flex: none; }
.field.grow { flex: 1; }
.field-label { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 11px; }
.remove { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--muted); cursor: pointer; }
.remove:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }
.stat-synced .field-label { color: var(--accent); }
.sync-chip { display: inline-flex; align-items: center; flex: none; height: 26px; padding: 0 10px; border: 1px solid var(--accent-line); border-radius: 20px; background: var(--accent-soft); color: var(--accent); font-size: 10px; }
.sync-inline { margin-left: 4px; padding: 1px 6px; border-radius: 10px; background: var(--accent-soft); color: var(--accent); font-size: 10px; font-weight: 400; }
.synced-hint { display: flex; align-items: center; gap: 7px; margin: 14px 0 0; color: var(--faint); font-size: 11px; }
.synced-hint svg { flex: none; color: var(--accent); }
.contact-hint { margin-top: 14px; }
.readonly-input :deep(.el-input__wrapper) { background: rgba(255, 255, 255, 0.03); box-shadow: none inset; }
.add-row { display: inline-flex; align-items: center; gap: 7px; margin-top: 16px; padding: 9px 14px; border: 1px dashed var(--line-strong); border-radius: 8px; background: transparent; color: var(--muted); font-size: 12px; cursor: pointer; transition: border-color 0.18s, color 0.18s; }
.add-row:hover { border-color: var(--accent); color: var(--accent); }
.empty-hint { padding: 20px; color: var(--faint); font-size: 12px; text-align: center; }

/* Preview */
.preview-panel { border-style: dashed; }
.stat-preview { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.preview-stat { display: flex; flex-direction: column; gap: 6px; padding: 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel-2); }
.preview-stat strong { color: var(--accent); font-size: 26px; font-weight: 700; line-height: 1; }
.preview-stat strong small { margin-left: 3px; font-size: 12px; font-weight: 400; }
.preview-stat span { color: var(--muted); font-size: 11px; }

/* Tags */
.tags { display: flex; flex-wrap: wrap; gap: 9px; min-height: 40px; margin-bottom: 18px; }
.tag { display: inline-flex; align-items: center; gap: 7px; padding: 7px 7px 7px 12px; border: 1px solid var(--accent-line); border-radius: 99px; background: var(--accent-soft); color: var(--accent); font-size: 12px; }
.tag button { display: grid; place-items: center; width: 18px; height: 18px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.08); color: inherit; cursor: pointer; }
.tag-add { display: flex; gap: 8px; }
.faint { color: var(--faint); font-size: 12px; }
.tag-preview { display: flex; flex-wrap: wrap; gap: 9px; min-height: 40px; }
.preview-tag { padding: 7px 14px; border: 1px solid var(--accent-line); border-radius: 99px; background: var(--accent-soft); color: var(--accent); font-size: 12px; }

/* Contact */
.contact-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.contact-preview { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.contact-item { display: flex; align-items: center; gap: 11px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel-2); }
.contact-icon { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: 8px; background: var(--accent-soft); color: var(--accent); }
.contact-item div { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.contact-item small { color: var(--faint); font-size: 10px; }
.contact-item strong { font-size: 12px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
.asset-link { display: flex; align-items: center; gap: 9px; padding: 13px 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel); color: var(--muted); font-size: 11px; text-align: left; cursor: pointer; transition: border-color 0.18s, color 0.18s; }
.asset-link:hover { border-color: var(--accent-line); color: var(--accent); }
.asset-link svg:first-child { flex: none; color: var(--accent); }
.asset-link span { flex: 1; }

/* Footer note */
.info-note { display: flex; align-items: center; gap: 9px; padding: 13px 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel); color: var(--muted); font-size: 11px; }
.info-note svg { flex: none; color: var(--accent); }
.info-note code { color: var(--accent); font-family: var(--mono); }

@media (max-width: 1200px) {
  .profile-hero { flex-direction: column; align-items: stretch; }
  .stat-preview { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  .contact-grid, .contact-preview { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .stat-row { flex-wrap: wrap; }
  .field.narrow, .field.grow { width: 100%; flex: auto; }
  .hero-metrics { flex-wrap: wrap; }
  .metric { flex: 1 1 45%; }
  .tab-bar { grid-template-columns: minmax(0, 1fr); }
  .stat-preview, .contact-grid, .contact-preview { grid-template-columns: minmax(0, 1fr); }
}
.full-width { width: 100%; }
</style>
