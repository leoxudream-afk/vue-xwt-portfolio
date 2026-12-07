<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ShieldCheck, Database, Download, Upload, RotateCcw, Info, FileJson, Globe2, Server, LockKeyhole } from '@lucide/vue'
import { api, auth } from '../api'
import { authState } from '../router'
import { useContentStore } from '../store'
import type { ContentData } from '../api'

const store = useContentStore()
const router = useRouter()
const online = ref(false)
const checkedAt = ref('')
const importInput = ref<HTMLInputElement | null>(null)
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const changing = ref(false)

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
  try {
    const data = JSON.parse(await file.text()) as ContentData
    let count = 0
    for (const item of modules) {
      const key = item.key as keyof ContentData
      if (key in data) {
        const ok = await store.save(key, data[key])
        if (!ok) throw new Error(store.state.error || `导入 ${item.label} 失败`)
        count++
      }
    }
    ElMessage.success(`已导入 ${count} 个数据模块`)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '文件格式不正确')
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

async function changePassword() {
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

onMounted(check)
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">系统 / Settings</div>
        <h1 class="page-title">系统设置</h1>
        <p class="page-desc">检查服务状态、备份与恢复内容数据，了解系统架构。</p>
      </div>
    </div>

    <div class="grid grid-2">
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">服务状态</h2><p class="panel-subtitle">内容 API 运行情况</p></div>
          <span class="chip" :class="online ? 'chip-accent' : ''"><span class="dot" :class="{ off: !online }" /> {{ online ? '运行中' : '离线' }}</span>
        </div>
        <div class="panel-body facts">
          <div><span>接口服务</span><code class="mono">/api/content</code></div>
          <div><span>媒体服务</span><code class="mono">/api/media</code></div>
          <div><span>检查时间</span><code class="mono">{{ checkedAt }}</code></div>
          <div><span>数据源</span><code class="mono">portfolio.json</code></div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">数据管理</h2><p class="panel-subtitle">备份、导入与恢复</p></div>
          <FileJson :size="18" class="accent" />
        </div>
        <div class="panel-body actions">
          <button class="action-btn" @click="exportData">
            <span class="action-icon"><Download :size="17" /></span>
            <span><strong>导出内容</strong><small>下载完整 JSON 备份文件</small></span>
          </button>
          <button class="action-btn" @click="importInput?.click()">
            <span class="action-icon"><Upload :size="17" /></span>
            <span><strong>导入内容</strong><small>从 JSON 备份恢复数据</small></span>
          </button>
          <input ref="importInput" type="file" accept="application/json,.json" hidden @change="importData" />
          <button class="action-btn danger" @click="reset">
            <span class="action-icon"><RotateCcw :size="17" /></span>
            <span><strong>恢复默认</strong><small>重置为初始示例内容</small></span>
          </button>
        </div>
      </section>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2 class="panel-title">安全设置</h2><p class="panel-subtitle">修改后台登录密码，新密码至少 6 位</p></div>
        <LockKeyhole :size="18" class="accent" />
      </div>
      <div class="panel-body password-form">
        <div class="field">
          <label class="field-label">当前密码</label>
          <el-input v-model="currentPassword" type="password" show-password placeholder="请输入当前密码" />
        </div>
        <div class="field">
          <label class="field-label">新密码</label>
          <el-input v-model="newPassword" type="password" show-password placeholder="至少 6 位" />
        </div>
        <div class="field">
          <label class="field-label">确认新密码</label>
          <el-input v-model="confirmPassword" type="password" show-password placeholder="再次输入新密码" @keydown.enter="changePassword" />
        </div>
        <button class="el-button el-button--primary el-button--small change-btn" :disabled="changing" @click="changePassword">
          {{ changing ? '修改中…' : '修改密码' }}
        </button>
      </div>
    </section>

    <div class="grid grid-2">
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">数据模块</h2><p class="panel-subtitle">共 {{ modules.length }} 个可管理模块</p></div>
          <Database :size="18" class="accent" />
        </div>
        <div class="panel-body module-list">
          <div v-for="item in modules" :key="item.key" class="module-row">
            <span>{{ item.label }}</span>
            <code class="mono">{{ item.key }}</code>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">系统架构</h2><p class="panel-subtitle">前台与后台如何协同</p></div>
          <Server :size="18" class="accent" />
        </div>
        <div class="panel-body architecture">
          <div class="arch-row"><span class="arch-tag">前台</span><code class="mono">index.html</code><span>Vue 3 静态作品集</span></div>
          <div class="arch-row"><span class="arch-tag">后台</span><code class="mono">admin.html</code><span>Vue 3 + Element Plus</span></div>
          <div class="arch-row"><span class="arch-tag">接口</span><code class="mono">Vite Middleware</code><span>RESTful JSON API</span></div>
          <div class="arch-row"><span class="arch-tag">存储</span><code class="mono">portfolio.json</code><span>原子写入 · 文件持久化</span></div>
          <p class="note"><Info :size="13" /> 当前 API 运行于 Vite 开发 / 预览服务中。若部署为纯静态托管，需将接口层迁移至独立 Node 服务或云函数。</p>
        </div>
      </section>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2 class="panel-title">使用说明</h2><p class="panel-subtitle">推荐的内容维护流程</p></div>
        <Globe2 :size="18" class="accent" />
      </div>
      <div class="panel-body steps">
        <div class="step"><span class="mono">01</span><div><strong>上传资源</strong><p>在「媒体资源」上传图片，复制生成的路径。</p></div></div>
        <div class="step"><span class="mono">02</span><div><strong>编辑内容</strong><p>在对应模块新增或修改数据，填写上一步复制的路径。</p></div></div>
        <div class="step"><span class="mono">03</span><div><strong>保存并验证</strong><p>保存后打开「查看站点」刷新页面，确认前台展示正常。</p></div></div>
        <div class="step"><span class="mono">04</span><div><strong>定期备份</strong><p>在本页导出 JSON 备份，避免误操作导致内容丢失。</p></div></div>
      </div>
    </section>

    <div class="panel footer-note"><ShieldCheck :size="15" /> 所有数据仅存储在本地项目文件中，不会上传到任何外部服务。</div>
  </div>
</template>

<style scoped>
.dot { display: inline-block; width: 6px; height: 6px; margin-right: 5px; border-radius: 50%; background: var(--success); box-shadow: 0 0 8px var(--success); }
.dot.off { background: var(--danger); box-shadow: 0 0 8px var(--danger); }
.facts > div { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 12px; }
.facts > div:last-child { border-bottom: 0; }
.facts code { color: var(--text); font-size: 11px; }
.actions { display: flex; flex-direction: column; gap: 8px; }
.action-btn { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel-2); color: var(--text); text-align: left; transition: border-color 0.18s, background 0.18s; }
.action-btn:hover { border-color: var(--accent-line); background: var(--panel-3); }
.action-btn.danger:hover { border-color: rgba(255, 100, 112, 0.5); }
.action-icon { display: grid; place-items: center; width: 34px; height: 34px; flex: none; border: 1px solid var(--line); border-radius: 8px; color: var(--accent); }
.action-btn.danger .action-icon { color: var(--danger); }
.action-btn span:last-child { display: flex; flex-direction: column; gap: 3px; }
.action-btn strong { font-size: 12px; font-weight: 600; }
.action-btn small { color: var(--faint); font-size: 11px; }
.module-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.module-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel-2); font-size: 12px; }
.module-row code { color: var(--faint); font-size: 10px; }
.architecture { display: flex; flex-direction: column; gap: 6px; }
.arch-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 12px; color: var(--muted); }
.arch-row code { color: var(--text); font-size: 11px; }
.arch-tag { min-width: 42px; padding: 3px 7px; border: 1px solid var(--accent-line); border-radius: 5px; background: var(--accent-soft); color: var(--accent); font-size: 10px; text-align: center; }
.note { display: flex; gap: 7px; margin: 12px 0 0; color: var(--faint); font-size: 11px; line-height: 1.6; }
.note svg { flex: none; margin-top: 2px; }
.steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.step { display: flex; gap: 10px; }
.step > span { color: var(--accent); font-size: 12px; }
.step strong { font-size: 12px; }
.step p { margin: 5px 0 0; color: var(--muted); font-size: 11px; line-height: 1.6; }
.footer-note { display: flex; align-items: center; gap: 8px; padding: 14px 18px; color: var(--muted); font-size: 11px; }
.password-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) auto; gap: 14px; align-items: end; }
.password-form .field { min-width: 0; }
.change-btn { height: 32px; white-space: nowrap; }
@media (max-width: 900px) { .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); } .password-form { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 620px) { .module-list, .steps, .password-form { grid-template-columns: minmax(0, 1fr); } }
</style>
