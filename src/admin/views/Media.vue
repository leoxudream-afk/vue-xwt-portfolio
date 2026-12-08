<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { UploadCloud, Images, Copy, Trash2, RefreshCw, FileVideo, FileText, Search, X } from '@lucide/vue'
import { api, readFileAsBase64, type MediaFile } from '../api'

const files = ref<MediaFile[]>([])
const loading = ref(false)
const uploading = ref(false)
const filter = ref('all')
const keyword = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const isVideo = (path: string) => /\.(mp4|webm|mov)$/i.test(path)
const isPdf = (path: string) => /\.pdf$/i.test(path)

function assetUrl(path: string): string {
  try {
    return path.split('/').map((part) => encodeURIComponent(part)).join('/')
  } catch {
    return path
  }
}

const filtered = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return files.value.filter((file) => {
    const group = file.path.startsWith('/images/')
      ? 'images'
      : file.path.startsWith('/icons/')
        ? 'icons'
        : file.path.startsWith('/files/')
          ? 'docs'
          : 'other'
    return (filter.value === 'all' || filter.value === group) && (!query || file.name.toLowerCase().includes(query))
  })
})

const groups = [
  { value: 'all', label: '全部' },
  { value: 'images', label: '项目图片' },
  { value: 'icons', label: '图标' },
  { value: 'docs', label: 'PDF 文档' },
  { value: 'other', label: '其他资源' },
]

async function refresh() {
  loading.value = true
  try {
    files.value = await api.getMedia()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '资源加载失败')
  } finally {
    loading.value = false
  }
}

async function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const base64 = await readFileAsBase64(file)
    const result = await api.uploadMedia(file.name, base64)
    ElMessage.success(`已上传 ${result.path}`)
    await refresh()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '上传失败')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function copyPath(path: string) {
  try {
    await navigator.clipboard.writeText(path)
    ElMessage.success('路径已复制')
  } catch {
    ElMessage.warning(`路径：${path}`)
  }
}

async function remove(file: MediaFile) {
  try {
    await ElMessageBox.confirm(`确认删除 ${file.path}？请确认前台没有引用该资源。`, '删除资源', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await api.deleteMedia(file.path)
    ElMessage.success('资源已删除')
    await refresh()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '删除失败')
  }
}

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`
}

onMounted(refresh)
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">系统 / Media</div>
        <h1 class="page-title">媒体资源</h1>
        <p class="page-desc">浏览站点静态资源、上传新图片，并复制路径用于内容配置。</p>
      </div>
      <div class="page-actions">
        <button class="el-button el-button--small" :disabled="loading" @click="refresh"><RefreshCw :size="14" :class="{ spin: loading }" /> 刷新</button>
        <button class="el-button el-button--primary el-button--small" :disabled="uploading" @click="fileInput?.click()">
          <UploadCloud :size="15" /> {{ uploading ? '上传中…' : '上传素材' }}
        </button>
        <input ref="fileInput" type="file" accept="image/*,video/*,application/pdf" hidden @change="onPick" />
      </div>
    </div>

    <section class="panel upload-panel">
      <div class="upload-inner" @click="fileInput?.click()">
        <span class="upload-icon"><UploadCloud :size="24" /></span>
        <div>
          <strong>点击上传图片、视频或 PDF 文档</strong>
          <p>图片与视频保存到 <code class="mono">/public/images/</code>，PDF 保存到 <code class="mono">/public/files/</code></p>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head toolbar">
        <div class="toolbar-left">
          <button
            v-for="group in groups"
            :key="group.value"
            class="filter"
            :class="{ active: filter === group.value }"
            @click="filter = group.value"
          >
            {{ group.label }}
          </button>
        </div>
        <div class="toolbar-right">
          <div class="search-box">
            <Search :size="14" />
            <input v-model="keyword" placeholder="搜索文件名…" />
            <button v-if="keyword" @click="keyword = ''"><X :size="13" /></button>
          </div>
          <span class="chip mono">{{ filtered.length }} 个文件</span>
        </div>
      </div>

      <div class="panel-body">
        <div class="media-grid">
          <article v-for="file in filtered" :key="file.path" class="file-card">
            <div class="preview">
              <video v-if="isVideo(file.path)" :src="assetUrl(file.path)" muted class="visual" />
              <span v-else-if="isPdf(file.path)" class="pdf-visual"><FileText :size="34" /></span>
              <img v-else :src="assetUrl(file.path)" :alt="file.name" class="visual" />
              <span v-if="isVideo(file.path)" class="badge"><FileVideo :size="11" /> 视频</span>
              <span v-else-if="isPdf(file.path)" class="badge"><FileText :size="11" /> PDF</span>
            </div>
            <div class="file-info">
              <strong class="truncate" :title="file.name">{{ file.name }}</strong>
              <span class="path truncate mono" :title="file.path">{{ file.path }}</span>
              <span class="meta mono">{{ formatSize(file.size) }} · {{ new Date(file.modified).toLocaleDateString('zh-CN') }}</span>
            </div>
            <div class="file-actions">
              <button class="action" @click="copyPath(file.path)"><Copy :size="13" /> 复制路径</button>
              <button class="action danger" @click="remove(file)"><Trash2 :size="13" /></button>
            </div>
          </article>
        </div>
        <div v-if="!filtered.length" class="empty"><Images :size="28" /><span>没有匹配的资源</span></div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.upload-panel { padding: 1px; }
.upload-inner { display: flex; align-items: center; gap: 16px; padding: 22px 24px; border: 1px dashed var(--line-strong); border-radius: 13px; cursor: pointer; transition: border-color 0.18s, background 0.18s; }
.upload-inner:hover { border-color: var(--accent); background: var(--accent-soft); }
.upload-icon { display: grid; place-items: center; width: 46px; height: 46px; flex: none; border: 1px solid var(--accent-line); border-radius: 12px; background: var(--accent-soft); color: var(--accent); }
.upload-inner strong { font-size: 13px; }
.upload-inner p { margin: 5px 0 0; color: var(--muted); font-size: 11px; }
.upload-inner code { color: var(--accent); }
.filter { padding: 7px 12px; border: 1px solid transparent; border-radius: 7px; background: transparent; color: var(--muted); font-size: 12px; }
.filter:hover { color: var(--text); }
.filter.active { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }
.search-box { display: flex; align-items: center; gap: 7px; width: 200px; height: 32px; padding: 0 9px; border: 1px solid var(--line); border-radius: 8px; color: var(--faint); }
.search-box:focus-within { border-color: var(--accent); }
.search-box input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text); font-size: 12px; }
.search-box button { display: grid; place-items: center; border: 0; background: transparent; color: var(--faint); }
.media-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.file-card { overflow: hidden; border: 1px solid var(--line); border-radius: 11px; background: var(--panel-2); transition: border-color 0.18s; }
.file-card:hover { border-color: var(--line-strong); }
.preview { position: relative; aspect-ratio: 16 / 10; overflow: hidden; background: var(--panel-3); }
.visual { width: 100%; height: 100%; object-fit: cover; }
.pdf-visual { display: grid; place-items: center; width: 100%; height: 100%; color: var(--accent); background: var(--panel-3); }
.badge { position: absolute; top: 8px; left: 8px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 7px; border-radius: 99px; background: rgba(0, 0, 0, 0.7); color: #fff; font-size: 10px; }
.file-info { display: flex; flex-direction: column; gap: 4px; padding: 11px 12px 6px; }
.file-info strong { font-size: 12px; font-weight: 500; }
.path { color: var(--accent); font-size: 10px; }
.meta { color: var(--faint); font-size: 10px; }
.file-actions { display: flex; gap: 5px; padding: 8px 12px 12px; }
.action { display: inline-flex; align-items: center; justify-content: center; gap: 5px; flex: 1; height: 28px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); font-size: 11px; }
.action:hover { border-color: var(--accent-line); color: var(--accent); }
.action.danger { flex: none; width: 32px; }
.action.danger:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 1200px) { .media-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 860px) { .media-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 520px) { .media-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
