<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Save, RefreshCw, Download, Plus, X, Eye, FileText, Image as ImageIcon, Moon, Sun, Link2, Files } from '@lucide/vue'
import { useContentStore } from '../store'
import { api, type ResumeData } from '../api'
import ImageField from '../components/ImageField.vue'

type ResumeTheme = 'dark' | 'light'

const store = useContentStore()
const content = computed(() => store.state.content)
const rendering = ref(false)
const previewKey = ref(Date.now())
const theme = ref<ResumeTheme>('dark')

const themeOptions: { value: ResumeTheme; label: string }[] = [
  { value: 'dark', label: '深色版' },
  { value: 'light', label: '浅色版' },
]

type EditorTab = 'profile' | 'basic' | 'contact' | 'skills' | 'careers'
const editorTabs: { key: EditorTab; label: string }[] = [
  { key: 'profile', label: '基础资料' },
  { key: 'basic', label: '基础信息' },
  { key: 'contact', label: '联系方式' },
  { key: 'skills', label: '专业技能' },
  { key: 'careers', label: '工作经历' },
]
const activeTab = ref<EditorTab>('profile')

function resumeUrl(kind: 'png' | 'pdf', which: ResumeTheme = theme.value) {
  const suffix = which === 'light' ? '-light' : ''
  return `/files/resume${suffix}.${kind}?t=${previewKey.value}`
}

const emptyResume: ResumeData = {
  name: '徐文涛',
  jobTitle: 'UI 设计师',
  avatar: '/images/resume-avatar.jpg',
  qr: '/xwt-qr.png',
  qrLabel: '扫码查看作品集',
  summary: '',
  basicInfo: [],
  contact: { phone: '', email: '' },
  skills: [],
  careers: [],
}

const draft = reactive<ResumeData>(clone(emptyResume))

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function resetDraft() {
  Object.assign(draft, clone(content.value?.resume || emptyResume))
}

watch(() => store.state.content, resetDraft)

onMounted(async () => {
  await store.load()
  resetDraft()
})

async function saveResume() {
  const ok = await store.save('resume', clone(draft))
  if (ok) {
    previewKey.value = Date.now()
    ElMessage.success('个人简历已保存并重新生成导出文件')
  } else {
    ElMessage.error(store.state.error || '保存失败')
  }
}

async function regenerate() {
  rendering.value = true
  try {
    await api.renderResumeFiles()
    previewKey.value = Date.now()
    ElMessage.success('PNG / PDF 已重新生成')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '生成失败')
  } finally {
    rendering.value = false
  }
}

function download(kind: 'png' | 'pdf', which: ResumeTheme = theme.value) {
  const link = document.createElement('a')
  link.href = resumeUrl(kind, which)
  const suffix = which === 'light' ? '-浅色' : ''
  link.download = `${draft.name || '个人简历'}${suffix}.${kind}`
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function downloadBoth() {
  download('png')
  download('pdf')
  ElMessage.success(`已下载${theme.value === 'light' ? '浅色' : '深色'}版 PNG 与 PDF`)
}

function updateDetails(career: ResumeData['careers'][number], value: string) {
  career.details = String(value)
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}
</script>

<template>
  <div class="page resume-page">
    <header class="resume-hero">
      <div class="hero-glow"></div>
      <div class="hero-main">
        <div class="page-eyebrow"><span></span> SITE INFO / RESUME</div>
        <h1 class="page-title">个人简历</h1>
        <p class="page-desc">编辑简历内容，保存后自动生成深色 / 浅色两套 PNG 与 A4 PDF。简历为主数据源，联系方式、工作经历与工作年限会同步到站点其它模块。</p>
      </div>
      <div class="hero-actions">
        <div class="theme-switch" role="tablist" aria-label="简历主题">
          <button
            v-for="opt in themeOptions"
            :key="opt.value"
            class="theme-switch-btn"
            :class="{ active: theme === opt.value }"
            role="tab"
            :aria-selected="theme === opt.value"
            @click="theme = opt.value"
          >
            <component :is="opt.value === 'dark' ? Moon : Sun" :size="14" /> {{ opt.label }}
          </button>
        </div>
        <button class="el-button el-button--small" :disabled="rendering" @click="regenerate">
          <RefreshCw :size="14" :class="{ spinning: rendering }" /> 重新生成
        </button>
        <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveResume">
          <Save :size="14" /> 保存并同步
        </button>
      </div>
    </header>

    <div class="resume-layout">
      <aside class="preview-column">
        <section class="panel preview-panel">
          <div class="panel-head preview-head">
            <div><h2 class="panel-title"><Eye :size="14" class="inline-icon" /> 导出预览</h2><p class="panel-subtitle">深色 / 浅色两套同步生成，保存后自动更新</p></div>
            <div class="download-actions">
              <div class="theme-switch compact" role="tablist" aria-label="预览主题">
                <button
                  v-for="opt in themeOptions"
                  :key="opt.value"
                  class="theme-switch-btn"
                  :class="{ active: theme === opt.value }"
                  role="tab"
                  @click="theme = opt.value"
                >
                  <component :is="opt.value === 'dark' ? Moon : Sun" :size="13" /> {{ opt.label }}
                </button>
              </div>
              <div class="download-row">
                <button class="el-button el-button--small" @click="download('png')"><ImageIcon :size="14" /> 图片</button>
                <button class="el-button el-button--small" @click="download('pdf')"><Download :size="14" /> PDF</button>
                <button class="el-button el-button--primary el-button--small" @click="downloadBoth"><Files :size="14" /> 双格式</button>
              </div>
            </div>
          </div>
          <div class="panel-body preview-body" :class="{ 'preview-light': theme === 'light' }">
            <div class="preview-stage">
              <img :src="resumeUrl('png')" :alt="`${theme === 'light' ? '浅色' : '深色'}个人简历预览`" class="resume-preview" />
            </div>
            <div class="export-note"><FileText :size="14" /> {{ theme === 'light' ? '浅色（白底金线）' : '深色（科技蓝金）' }} · PNG 1000×1400 / PDF A4 竖版</div>
          </div>
        </section>
      </aside>

      <div class="editor-column">
        <div class="sync-banner">
          <div class="sync-icon"><Link2 :size="18" /></div>
          <div class="sync-copy">
            <strong>简历为主数据源</strong>
            <span>保存时会自动同步：联系方式 → 站点「个人档案」 · 工作经历 → 站点「工作经历」 · 工作年限 → 站点「数据统计」。一处修改，全局一致。</span>
          </div>
        </div>

        <div class="editor-tabs" role="tablist" aria-label="简历编辑分区">
          <button
            v-for="tab in editorTabs"
            :key="tab.key"
            class="editor-tab"
            :class="{ active: activeTab === tab.key }"
            role="tab"
            :aria-selected="activeTab === tab.key"
            @click="activeTab = tab.key"
          >{{ tab.label }}</button>
        </div>

      <section v-if="activeTab === 'profile'" class="panel editor-panel span-2">
        <div class="panel-head">
          <div><h2 class="panel-title">基础资料</h2><p class="panel-subtitle">姓名、岗位、头像、二维码与个人简介</p></div>
        </div>
        <div class="panel-body profile-grid">
          <div class="field">
            <label class="field-label">姓名</label>
            <el-input v-model="draft.name" placeholder="徐文涛" />
          </div>
          <div class="field">
            <label class="field-label">求职岗位</label>
            <el-input v-model="draft.jobTitle" placeholder="UI 设计师" />
          </div>
          <div class="field">
            <label class="field-label">二维码说明</label>
            <el-input v-model="draft.qrLabel" placeholder="扫码查看作品集" />
          </div>
          <div class="field span-2">
            <label class="field-label">个人简介</label>
            <el-input v-model="draft.summary" type="textarea" :rows="4" placeholder="简要描述经验、专长与设计理念" />
          </div>
          <div class="field span-2 image-fields">
            <ImageField v-model="draft.avatar" label="头像图片" hint="建议使用方形或圆形裁剪效果较好的图片" />
            <ImageField v-model="draft.qr" label="前台分享二维码" hint="与前台分享链接使用同一张二维码，导出时保持高清" />
          </div>
        </div>
      </section>

      <section v-if="activeTab === 'basic'" class="panel editor-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">基础信息</h2><p class="panel-subtitle">年龄、经验、学历等左侧信息卡</p></div>
          <button class="mini-add" title="添加一行" @click="draft.basicInfo.push({ label: '', value: '' })"><Plus :size="14" /></button>
        </div>
        <div class="panel-body">
          <div v-for="(row, index) in draft.basicInfo" :key="index" class="row-pair">
            <el-input v-model="row.label" placeholder="标签，如 学 历" />
            <el-input v-model="row.value" placeholder="内容，如 全日制本科" />
            <button class="remove" title="删除" @click="draft.basicInfo.splice(index, 1)"><X :size="15" /></button>
          </div>
          <div v-if="!draft.basicInfo.length" class="empty-hint">暂无基础信息，点击右上角添加</div>
        </div>
      </section>

      <section v-if="activeTab === 'contact'" class="panel editor-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">联系方式 <span class="sync-tag">同步至站点个人档案</span></h2><p class="panel-subtitle">简历卡中展示的电话与邮箱，保存后同步到前台联系信息</p></div>
        </div>
        <div class="panel-body contact-grid">
          <div class="field">
            <label class="field-label">手机号</label>
            <el-input v-model="draft.contact.phone" placeholder="18200000000" />
          </div>
          <div class="field">
            <label class="field-label">邮箱</label>
            <el-input v-model="draft.contact.email" placeholder="name@example.com" />
          </div>
        </div>
      </section>

      <section v-if="activeTab === 'skills'" class="panel editor-panel span-2">
        <div class="panel-head">
          <div><h2 class="panel-title">专业技能</h2><p class="panel-subtitle">每行一条，导出时最多展示 8 条</p></div>
          <button class="mini-add" title="添加技能" @click="draft.skills.push('')"><Plus :size="14" /></button>
        </div>
        <div class="panel-body">
          <div v-for="(skill, index) in draft.skills" :key="index" class="row-pair skill-row">
            <span class="row-index mono">{{ String(index + 1).padStart(2, '0') }}</span>
            <el-input v-model="draft.skills[index]" type="textarea" :rows="2" placeholder="描述一项专业技能" />
            <button class="remove" title="删除" @click="draft.skills.splice(index, 1)"><X :size="15" /></button>
          </div>
          <div v-if="!draft.skills.length" class="empty-hint">暂无专业技能，点击右上角添加</div>
          <button class="add-row" @click="draft.skills.push('')"><Plus :size="15" /> 添加技能</button>
        </div>
      </section>

      <section v-if="activeTab === 'careers'" class="panel editor-panel span-2">
        <div class="panel-head">
          <div><h2 class="panel-title">工作经历 <span class="sync-tag">同步至站点工作经历</span></h2><p class="panel-subtitle">每行一条工作亮点，导出时最多展示 3 段经历，保存后同步到前台时间线</p></div>
          <button class="mini-add" title="添加经历" @click="draft.careers.push({ time: '', company: '', role: '', details: [] })"><Plus :size="14" /></button>
        </div>
        <div class="panel-body career-list">
          <div v-for="(career, index) in draft.careers" :key="index" class="career-card">
            <div class="career-top">
              <div class="field"><label class="field-label">时间</label><el-input v-model="career.time" placeholder="2022 - 至今" /></div>
              <div class="field grow"><label class="field-label">公司</label><el-input v-model="career.company" placeholder="公司名称" /></div>
              <div class="field"><label class="field-label">岗位</label><el-input v-model="career.role" placeholder="UI 设计师" /></div>
              <button class="remove" title="删除" @click="draft.careers.splice(index, 1)"><X :size="15" /></button>
            </div>
            <div class="field">
              <label class="field-label">工作亮点（每行一条）</label>
              <el-input
                :model-value="career.details.join('\n')"
                type="textarea"
                :rows="5"
                placeholder="负责 PC / APP / 小程序界面设计"
                @update:model-value="updateDetails(career, String($event))"
              />
            </div>
          </div>
          <div v-if="!draft.careers.length" class="empty-hint">暂无工作经历，点击右上角添加</div>
          <button class="add-row" @click="draft.careers.push({ time: '', company: '', role: '', details: [] })"><Plus :size="15" /> 添加工作经历</button>
        </div>
      </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.resume-page {
  width: 100%;
}
.resume-hero {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  padding: 26px 28px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 18px;
  background: linear-gradient(120deg, rgba(17, 28, 43, 0.96), rgba(9, 20, 34, 0.9));
  overflow: hidden;
}
.hero-glow {
  position: absolute;
  inset: auto auto -120px 40%;
  width: 320px;
  height: 320px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(200, 179, 141, 0.12), transparent 70%);
  pointer-events: none;
}
.hero-main,
.hero-actions {
  position: relative;
  z-index: 1;
}
.page-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #c8b38d;
  font-family: var(--mono, monospace);
  font-size: 10px;
  letter-spacing: 0.14em;
}
.page-eyebrow span {
  width: 18px;
  height: 2px;
  background: #c8b38d;
}
.page-title {
  margin: 10px 0 8px;
  font-size: 30px;
  font-weight: 700;
  color: #fff;
}
.page-desc {
  margin: 0;
  color: rgba(255, 255, 255, 0.48);
  font-size: 13px;
  line-height: 1.7;
}
.hero-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.theme-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.25);
}
.theme-switch.compact .theme-switch-btn {
  padding: 5px 10px;
  font-size: 11px;
}
.theme-switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 13px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  cursor: pointer;
  transition: background 0.18s, color 0.18s;
}
.theme-switch-btn:hover {
  color: #fff;
}
.theme-switch-btn.active {
  background: rgba(200, 179, 141, 0.14);
  color: #c8b38d;
  box-shadow: inset 0 0 0 1px rgba(200, 179, 141, 0.3);
}
.sync-banner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  border: 1px solid rgba(200, 179, 141, 0.22);
  border-radius: 14px;
  background: linear-gradient(100deg, rgba(200, 179, 141, 0.07), rgba(16, 25, 38, 0.5));
}
.sync-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 10px;
  background: rgba(200, 179, 141, 0.12);
  color: #c8b38d;
}
.sync-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.sync-copy strong {
  color: #e8f5c0;
  font-size: 13px;
}
.sync-copy span {
  color: rgba(255, 255, 255, 0.5);
  font-size: 11px;
  line-height: 1.6;
}
.sync-tag {
  display: inline-block;
  margin-left: 8px;
  padding: 2px 8px;
  border: 1px solid rgba(200, 179, 141, 0.28);
  border-radius: 20px;
  background: rgba(200, 179, 141, 0.06);
  color: #c8b38d;
  font-size: 10px;
  font-weight: 500;
  vertical-align: 2px;
}
.editor-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.2);
}
.editor-tab {
  flex: 1;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  cursor: pointer;
  transition: background 0.18s, color 0.18s;
}
.editor-tab:hover {
  color: #fff;
}
.editor-tab.active {
  background: rgba(200, 179, 141, 0.14);
  color: #c8b38d;
  box-shadow: inset 0 0 0 1px rgba(200, 179, 141, 0.3);
}
.resume-layout {
  display: grid;
  grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.18fr);
  gap: 18px;
  margin-top: 20px;
  align-items: start;
}
.preview-column {
  position: sticky;
  top: 16px;
  align-self: start;
  height: calc(100vh - 32px);
  max-height: calc(100vh - 32px);
  display: flex;
  flex-direction: column;
}
.preview-panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}
.editor-column {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  min-width: 0;
}
.span-2 {
  grid-column: 1 / -1;
}
.panel {
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 16px;
  background: rgba(16, 25, 38, 0.86);
  overflow: hidden;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 4px;
  color: #fff;
  font-size: 16px;
}
.panel-subtitle {
  margin: 0;
  color: rgba(255, 255, 255, 0.4);
  font-size: 11px;
}
.panel-body {
  padding: 20px;
}
.profile-grid,
.contact-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.field-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
}
.field-label::before {
  content: '';
  display: inline-block;
  width: 3px;
  height: 11px;
  margin-right: 7px;
  border-radius: 2px;
  background: #c8b38d;
  vertical-align: -1px;
}
.image-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.row-pair {
  display: grid;
  grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr) 30px;
  gap: 10px;
  align-items: center;
}
.row-pair + .row-pair {
  margin-top: 12px;
}
.row-index {
  color: rgba(255, 255, 255, 0.3);
  font-size: 12px;
}
.remove,
.mini-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
}
.remove:hover {
  border-color: rgba(255, 120, 120, 0.5);
  color: #ff8a8a;
}
.mini-add:hover {
  border-color: #c8b38d;
  color: #c8b38d;
}
.empty-hint {
  padding: 16px;
  border: 1px dashed rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.32);
  font-size: 12px;
  text-align: center;
}
.add-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  padding: 8px 12px;
  border: 1px dashed rgba(200, 179, 141, 0.35);
  border-radius: 9px;
  background: transparent;
  color: #c8b38d;
  font-size: 12px;
  cursor: pointer;
}
.career-card {
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
}
.career-card + .career-card {
  margin-top: 14px;
}
.career-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 30px;
  gap: 10px;
  align-items: end;
  margin-bottom: 14px;
}
.career-top .field.grow {
  grid-column: 1 / -1;
  grid-row: 1;
}
.grow {
  flex: 1;
}
.inline-icon {
  vertical-align: -2px;
}
.download-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.preview-head {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}
.preview-head .download-actions {
  justify-content: space-between;
  width: 100%;
}
.download-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.preview-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  min-height: 0;
  background: #07111d;
  transition: background 0.2s;
  overflow: hidden;
}
.preview-body.preview-light {
  background: #e9e4d6;
}
.preview-stage {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 0;
}
.resume-preview {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 100%;
  object-fit: contain;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
}
.export-note {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.35);
  font-size: 11px;
}
.preview-light .export-note {
  color: rgba(60, 50, 30, 0.6);
}
.spinning {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
@media (max-width: 1080px) {
  .resume-layout {
    grid-template-columns: 1fr;
  }
  .preview-column {
    position: static;
    height: auto;
    max-height: none;
  }
}
@media (max-width: 900px) {
  .resume-hero {
    flex-direction: column;
    align-items: flex-start;
  }
  .editor-column,
  .profile-grid,
  .contact-grid,
  .image-fields {
    grid-template-columns: 1fr;
  }
  .editor-tabs {
    flex-wrap: wrap;
  }
  .editor-tab {
    min-width: calc(33.333% - 4px);
  }
  .career-top {
    grid-template-columns: 1fr 30px;
  }
  .career-top .field {
    grid-column: 1;
  }
  .career-top .field.grow {
    grid-column: 1;
    grid-row: auto;
  }
  .career-top .remove {
    grid-column: 2;
    grid-row: 1;
  }
}
</style>
