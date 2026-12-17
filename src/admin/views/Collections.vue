<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus, Pencil, Trash2, Layers3, Image as ImageIcon, Video, FileText,
  ArrowUp, ArrowDown, Check, X, UploadCloud, LoaderCircle,
} from '@lucide/vue'
import { useContentStore } from '../store'
import ImageField from '../components/ImageField.vue'
import { api, readFileAsBase64, type PortfolioCollection, type CollectionMedia } from '../api'

const store = useContentStore()
const collections = computed<PortfolioCollection[]>(() => store.state.content?.portfolioCollections || [])

const drawer = ref(false)
const editingId = ref('')
const tagsText = ref('')
const batchInput = ref<HTMLInputElement | null>(null)
const batchUploading = ref(false)
const batchProgress = ref('')
const draft = reactive<PortfolioCollection>({
  id: '', title: '', titleEn: '', subtitle: '', cover: '',
  year: '', role: '', tags: [], description: '', media: [], visible: true,
})

const yearOptions = computed(() => {
  const current = draft.year.trim()
  const all = [
    ...collections.value.map((c) => c.year),
    ...(store.state.content?.galleryWorks || []).map((w) => w.year),
    current,
  ]
  return [...new Set(all.filter(Boolean))].sort().reverse()
})
const roleOptions = ['UI/UX设计师', '产品设计', '视觉设计', '交互设计', 'UI设计', '前端开发', '全栈开发']

const mediaCount = computed(() => draft.media.filter((item) => item.src.trim()).length)
const imageCount = computed(() => draft.media.filter((item) => item.type === 'image' && item.src.trim()).length)
const videoCount = computed(() => draft.media.filter((item) => item.type === 'video' && item.src.trim()).length)
const pdfCount = computed(() => draft.media.filter((item) => item.type === 'pdf' && item.src.trim()).length)

async function refreshPdfs() {
  try {
    await api.regenerateCollectionPdfs()
    return true
  } catch {
    return false
  }
}

function emptyMedia(type: CollectionMedia['type']): CollectionMedia {
  const base: CollectionMedia = { type, src: '', title: '', desc: '' }
  if (type === 'video') base.poster = ''
  return base
}

function openCreate() {
  editingId.value = ''
  const maxNo = collections.value.reduce((max, item) => {
    const no = Number(item.id.match(/\d+/)?.[0] || 0)
    return Math.max(max, no)
  }, 0)
  Object.assign(draft, {
    id: `col-${String(maxNo + 1).padStart(2, '0')}`,
    title: '', titleEn: '', subtitle: '', cover: '',
    year: String(new Date().getFullYear()), role: '', tags: [], description: '', media: [], visible: true,
  })
  tagsText.value = ''
  drawer.value = true
}

function openEdit(item: PortfolioCollection) {
  editingId.value = item.id
  Object.assign(draft, JSON.parse(JSON.stringify(item)))
  tagsText.value = item.tags.join('\n')
  drawer.value = true
}

async function save() {
  if (!draft.title.trim()) return ElMessage.warning('请填写作品集名称')
  if (collections.value.some((item) => item.id === draft.id && item.id !== editingId.value)) {
    return ElMessage.warning('作品集 ID 已存在')
  }
  const record: PortfolioCollection = {
    ...JSON.parse(JSON.stringify(draft)),
    tags: tagsText.value.split('\n').map((item) => item.trim()).filter(Boolean),
    media: draft.media.filter((item) => item.src.trim()),
  }
  const next = [...collections.value]
  const index = next.findIndex((item) => item.id === editingId.value)
  if (index >= 0) next[index] = record
  else next.push(record)
  const ok = await store.save('portfolioCollections', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  drawer.value = false
  const pdfOk = await refreshPdfs()
  ElMessage.success(pdfOk ? '作品集已保存，PDF 已更新' : '作品集已保存，但 PDF 生成失败')
}

async function remove(item: PortfolioCollection) {
  try {
    await ElMessageBox.confirm(`删除作品集「${item.title}」及其 ${item.media.length} 项素材配置？`, '删除确认', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  const ok = await store.save('portfolioCollections', collections.value.filter((entry) => entry.id !== item.id))
  if (!ok) return ElMessage.error(store.state.error || '删除失败')
  await refreshPdfs()
  ElMessage.success('作品集已删除')
}

async function toggleVisible(item: PortfolioCollection) {
  const next = collections.value.map((entry) =>
    entry.id === item.id ? { ...entry, visible: entry.visible === false } : entry,
  )
  const ok = await store.save('portfolioCollections', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  await refreshPdfs()
  ElMessage.success(item.visible === false ? '已恢复展示' : '已隐藏作品集')
}

async function move(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= collections.value.length) return
  const next = [...collections.value]
  const current = next[index]
  const swapped = next[target]
  if (!current || !swapped) return
  next[index] = swapped
  next[target] = current
  if (await store.save('portfolioCollections', next)) await refreshPdfs()
}

function addMedia(type: CollectionMedia['type']) {
  draft.media.push(emptyMedia(type))
}

function typeFromFile(file: File): CollectionMedia['type'] {
  if (file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name)) return 'video'
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'pdf'
  return 'image'
}

async function onBatchPick(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || [])
  input.value = ''
  if (!files.length) return

  batchUploading.value = true
  let added = 0
  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!file) continue
      batchProgress.value = `${i + 1}/${files.length}`
      try {
        const data = await readFileAsBase64(file)
        const result = await api.uploadMedia(file.name, data)
        const type = typeFromFile(file)
        const item: CollectionMedia = {
          type,
          src: result.path,
          title: file.name.replace(/\.[^.]+$/, ''),
          desc: '',
        }
        if (type === 'video') item.poster = ''
        draft.media.push(item)
        added++
      } catch (error) {
        ElMessage.error(`${file.name} 上传失败：${error instanceof Error ? error.message : '未知错误'}`)
      }
    }
    if (added) ElMessage.success(`已添加 ${added} 项素材，记得保存作品集`)
  } finally {
    batchUploading.value = false
    batchProgress.value = ''
  }
}

function removeMedia(index: number) {
  draft.media.splice(index, 1)
}

function moveMedia(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= draft.media.length) return
  const current = draft.media[index]
  const swapped = draft.media[target]
  if (!current || !swapped) return
  draft.media[index] = swapped
  draft.media[target] = current
}

function typeLabel(type: CollectionMedia['type']) {
  return type === 'pdf' ? 'PDF 文档' : type === 'video' ? '视频' : '图片'
}

onMounted(() => store.load())
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">内容管理 / Collections</div>
        <h1 class="page-title">作品集</h1>
        <p class="page-desc">每套作品集可包含多张图片、视频与 PDF，前台会在「作品集」栏目集中展示。</p>
      </div>
      <div class="page-actions">
        <button class="el-button el-button--primary el-button--small" @click="openCreate"><Plus :size="15" /> 新建作品集</button>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2 class="panel-title">全部作品集</h2><p class="panel-subtitle">共 {{ collections.length }} 套</p></div>
        <span class="chip mono">{{ collections.reduce((sum, item) => sum + item.media.length, 0) }} 项素材</span>
      </div>
      <div class="table-wrap">
        <el-table :data="collections" row-key="id" v-loading="store.state.loading" style="width: 100%">
          <el-table-column label="封面" width="92">
            <template #default="{ row }"><img class="thumb" :src="row.cover" :alt="row.title" /></template>
          </el-table-column>
          <el-table-column label="作品集" min-width="240">
            <template #default="{ row }">
              <div class="cell-title">{{ row.title }}</div>
              <div class="cell-sub truncate">{{ row.subtitle || row.titleEn }}</div>
            </template>
          </el-table-column>
          <el-table-column label="素材" width="210">
            <template #default="{ row }">
              <div class="chip-list">
                <span class="chip" v-if="row.media.some((m: CollectionMedia) => m.type === 'image')"><ImageIcon :size="11" /> {{ row.media.filter((m: CollectionMedia) => m.type === 'image').length }} 图</span>
                <span class="chip" v-if="row.media.some((m: CollectionMedia) => m.type === 'video')"><Video :size="11" /> {{ row.media.filter((m: CollectionMedia) => m.type === 'video').length }} 视频</span>
                <span class="chip" v-if="row.media.some((m: CollectionMedia) => m.type === 'pdf')"><FileText :size="11" /> {{ row.media.filter((m: CollectionMedia) => m.type === 'pdf').length }} PDF</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="标签" min-width="180">
            <template #default="{ row }">
              <div class="chip-list"><span v-for="tag in row.tags.slice(0, 2)" :key="tag" class="chip">{{ tag }}</span></div>
            </template>
          </el-table-column>
          <el-table-column label="ID" width="100">
            <template #default="{ row }"><code class="mono faint">{{ row.id }}</code></template>
          </el-table-column>
          <el-table-column label="展示" width="86" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.visible !== false"
                size="small"
                :title="row.visible === false ? '点击恢复展示' : '点击隐藏'"
                @change="toggleVisible(row)"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" align="right">
            <template #default="{ row }">
              <div class="row-actions">
                <button class="mini" title="上移" @click="move(row, -1)"><ArrowUp :size="14" /></button>
                <button class="mini" title="下移" @click="move(row, 1)"><ArrowDown :size="14" /></button>
                <button class="mini" title="编辑" @click="openEdit(row)"><Pencil :size="14" /></button>
                <button class="mini danger" title="删除" @click="remove(row)"><Trash2 :size="14" /></button>
              </div>
            </template>
          </el-table-column>
          <template #empty><div class="empty"><Layers3 :size="28" /><span>暂无作品集，点击右上角新建</span></div></template>
        </el-table>
      </div>
    </section>

    <el-drawer
      v-model="drawer"
      :title="editingId ? '编辑作品集' : '新建作品集'"
      size="min(1240px, 96vw)"
      class="collection-editor"
      destroy-on-close
    >
      <div class="editor-shell">
        <div class="editor-main">
          <div class="main-scroll">
            <div class="title-row">
              <input
                v-model="draft.title"
                class="title-input"
                maxlength="50"
                placeholder="输入作品集名称"
              />
              <span class="counter mono">{{ draft.title.length }}/50</span>
            </div>
            <textarea
              v-model="draft.subtitle"
              class="subtitle-input"
              rows="2"
              placeholder="一句话副标题，例如：从业务梳理到高保真交付的完整过程"
            ></textarea>
            <textarea
              v-model="draft.description"
              class="description-input"
              rows="4"
              placeholder="可以直接输入文字，在这里介绍你的作品集…"
            ></textarea>

            <div class="stream-head">
              <div>
                <h3>作品内容</h3>
                <p>可批量上传图片/视频/PDF，或逐个添加空位后填写路径；按顺序展示在详情页</p>
              </div>
              <div class="stream-add">
                <button class="batch" :disabled="batchUploading" @click="batchInput?.click()">
                  <LoaderCircle v-if="batchUploading" :size="13" class="spin" />
                  <UploadCloud v-else :size="13" />
                  {{ batchUploading ? `上传中 ${batchProgress}` : '批量上传' }}
                </button>
                <button @click="addMedia('image')"><ImageIcon :size="13" /> 图片</button>
                <button @click="addMedia('video')"><Video :size="13" /> 视频</button>
                <button @click="addMedia('pdf')"><FileText :size="13" /> PDF</button>
              </div>
            </div>

            <div class="media-stream">
              <article v-for="(item, index) in draft.media" :key="index" class="media-block">
                <div class="block-head">
                  <span class="block-index mono">{{ String(index + 1).padStart(2, '0') }}</span>
                  <span class="chip chip-accent">{{ typeLabel(item.type) }}</span>
                  <select v-model="item.type" class="type-select">
                    <option value="image">图片</option>
                    <option value="video">视频</option>
                    <option value="pdf">PDF 文档</option>
                  </select>
                  <div class="block-tools">
                    <button title="上移" @click="moveMedia(index, -1)"><ArrowUp :size="14" /></button>
                    <button title="下移" @click="moveMedia(index, 1)"><ArrowDown :size="14" /></button>
                    <button class="danger" title="移除" @click="removeMedia(index)"><X :size="14" /></button>
                  </div>
                </div>
                <ImageField
                  :model-value="item.src"
                  :label="`${typeLabel(item.type)}文件`"
                  :accept="item.type === 'pdf' ? 'application/pdf' : item.type === 'video' ? 'video/*' : 'image/*'"
                  :video="item.type === 'video'"
                  :pdf="item.type === 'pdf'"
                  @update:model-value="(value) => (item.src = value)"
                />
                <div class="block-fields">
                  <input v-model="item.title" placeholder="素材标题" />
                  <input v-if="item.type === 'video'" v-model="item.poster" placeholder="视频封面路径（可选）" />
                  <input v-model="item.desc" placeholder="一句话说明（可选）" />
                </div>
              </article>

              <button v-if="draft.media.length" class="add-block" @click="addMedia('image')">
                <Plus :size="18" /> 添加下一个内容
              </button>
              <div v-else class="stream-empty">
                <ImageIcon :size="30" />
                <p>还没有内容，点击上方「图片 / 视频 / PDF」开始添加</p>
              </div>
            </div>
          </div>
        </div>

        <aside class="editor-side">
          <div class="side-inner">
            <div class="side-section">
              <div class="side-heading">封面设置</div>
              <ImageField v-model="draft.cover" label="作品集封面" hint="前台作品集卡片与详情页 Banner 使用此图" />
            </div>

            <div class="side-section">
              <div class="side-heading">基本信息</div>
              <label class="side-label">作品集 ID *</label>
              <el-input v-model="draft.id" :disabled="!!editingId" placeholder="col-01" />
              <div class="side-hint">前台路径 #/works/collections/{id}，创建后不可修改</div>

              <label class="side-label">英文标题</label>
              <el-input v-model="draft.titleEn" placeholder="ENTERPRISE UI COLLECTION" />

              <div class="side-row">
                <div>
                  <label class="side-label">年份</label>
                  <el-select v-model="draft.year" filterable allow-create default-first-option placeholder="选择年份" class="full-width">
                    <el-option v-for="year in yearOptions" :key="year" :label="year" :value="year" />
                  </el-select>
                </div>
                <div>
                  <label class="side-label">角色</label>
                  <el-select v-model="draft.role" filterable allow-create default-first-option placeholder="选择角色" class="full-width">
                    <el-option v-for="role in roleOptions" :key="role" :label="role" :value="role" />
                  </el-select>
                </div>
              </div>
            </div>

            <div class="side-section">
              <div class="side-heading">标签</div>
              <textarea
                v-model="tagsText"
                class="tags-input"
                rows="4"
                placeholder="每行一个标签"
              ></textarea>
              <div class="side-hint">最多建议 6 个，前台详情页以胶囊标签展示</div>
            </div>

            <div class="side-section">
              <div class="side-heading">展示设置</div>
              <div class="side-switch">
                <el-switch v-model="draft.visible" />
                <span>前台展示此作品集</span>
              </div>
              <div class="side-hint">关闭后该作品集不会出现在前台「作品集」栏目</div>
            </div>
          </div>
        </aside>
      </div>

      <input
        ref="batchInput"
        type="file"
        accept="image/*,video/*,application/pdf"
        multiple
        hidden
        @change="onBatchPick"
      />

      <template #footer>
        <div class="editor-footer">
          <div class="footer-info">
            <span class="chip mono">{{ imageCount }} 图 · {{ videoCount }} 视频 · {{ pdfCount }} PDF</span>
            <span class="save-state">
              <Check v-if="store.state.lastSaved" :size="13" />
              {{ store.state.saving ? '保存中…' : store.state.lastSaved ? `已保存 ${store.state.lastSaved}` : '自动保存已就绪' }}
            </span>
          </div>
          <div class="footer-actions">
            <button class="el-button el-button--small" @click="drawer = false"><X :size="14" /> 取消</button>
            <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="save">
              <Check :size="14" /> {{ store.state.saving ? '保存中…' : '保存作品集' }}
            </button>
          </div>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.table-wrap { overflow-x: auto; padding: 4px 12px 0; }
.cell-title { font-size: 13px; font-weight: 500; }
.cell-sub { margin-top: 3px; color: var(--faint); font-size: 11px; }
.row-actions { display: flex; justify-content: flex-end; gap: 4px; }
.mini { display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); }
.mini:hover { border-color: var(--accent-line); color: var(--accent); }
.mini.danger:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }

/* ---------- Editor shell ---------- */
:deep(.collection-editor .el-drawer__body) {
  display: flex;
  padding: 0;
  overflow: hidden;
}
:deep(.collection-editor .el-drawer__header) {
  margin-bottom: 0;
  padding: 16px 24px;
}
:deep(.collection-editor .el-drawer__footer) {
  padding: 0;
}

.editor-shell {
  display: flex;
  flex: 1;
  min-height: 0;
}

.editor-main {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(200, 179, 141, 0.04), transparent 55%),
    var(--panel);
}

.main-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 32px clamp(24px, 5vw, 72px) 48px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}

.title-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font-size: clamp(22px, 3vw, 32px);
  font-weight: 600;
  letter-spacing: -0.02em;
}
.title-input::placeholder { color: var(--faint); }

.counter { color: var(--faint); font-size: 11px; }

.subtitle-input,
.description-input {
  display: block;
  width: 100%;
  margin-top: 20px;
  padding: 0;
  border: 0;
  outline: 0;
  resize: vertical;
  background: transparent;
  color: var(--text);
  font-family: inherit;
  line-height: 1.8;
}
.subtitle-input { font-size: 14px; color: var(--muted); }
.description-input { min-height: 96px; font-size: 13px; }
.subtitle-input::placeholder,
.description-input::placeholder { color: var(--faint); }

.stream-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin: 42px 0 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}
.stream-head h3 { margin: 0; font-size: 15px; font-weight: 600; }
.stream-head p { margin: 5px 0 0; color: var(--muted); font-size: 11px; }
.stream-add { display: flex; gap: 6px; flex: none; }
.stream-add button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 11px;
  border: 1px solid var(--line-strong);
  border-radius: 8px;
  background: var(--panel-2);
  color: var(--text);
  font-size: 11px;
  transition: border-color 0.18s, color 0.18s;
}
.stream-add button:hover { border-color: var(--accent-line); color: var(--accent); }
.stream-add button.batch { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }
.stream-add button.batch:disabled { opacity: 0.7; cursor: wait; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.media-stream { display: flex; flex-direction: column; gap: 18px; }

.media-block {
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.02), transparent 40%),
    var(--panel-2);
}
.block-head { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
.block-index { color: var(--accent); font-size: 12px; }
.type-select {
  padding: 5px 8px;
  border: 1px solid var(--line);
  border-radius: 7px;
  outline: 0;
  background: var(--panel-3);
  color: var(--muted);
  font-size: 11px;
}
.block-tools { display: flex; gap: 4px; margin-left: auto; }
.block-tools button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--line);
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
}
.block-tools button:hover { border-color: var(--accent-line); color: var(--accent); }
.block-tools button.danger:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }

.block-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.block-fields input {
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 7px;
  outline: 0;
  background: var(--el-fill-color-blank);
  color: var(--text);
  font-size: 12px;
}
.block-fields input:focus { border-color: var(--accent); }

.add-block {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 64px;
  border: 1px dashed var(--line-strong);
  border-radius: 10px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
}
.add-block:hover { border-color: var(--accent); color: var(--accent); }

.stream-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 56px 20px;
  border: 1px dashed var(--line-strong);
  border-radius: 10px;
  color: var(--faint);
  font-size: 12px;
}
.stream-empty p { margin: 0; }

/* ---------- Side panel ---------- */
.editor-side {
  width: 320px;
  flex: none;
  border-left: 1px solid var(--line);
  background: var(--bg-deep);
}
.side-inner { height: 100%; overflow-y: auto; padding: 24px 20px 40px; }
.side-section + .side-section { margin-top: 26px; padding-top: 22px; border-top: 1px solid var(--line); }
.side-heading {
  margin-bottom: 14px;
  color: var(--accent);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.side-heading::before { content: ''; display: inline-block; width: 10px; height: 1px; margin-right: 8px; vertical-align: middle; background: var(--accent); }
.side-label { display: block; margin: 14px 0 6px; color: var(--muted); font-size: 11px; }
.side-hint { margin-top: 6px; color: var(--faint); font-size: 10px; line-height: 1.5; }
.side-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.tags-input {
  width: 100%;
  padding: 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  outline: 0;
  resize: vertical;
  background: var(--el-fill-color-blank);
  color: var(--text);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.7;
}
.tags-input:focus { border-color: var(--accent); }
.tags-input::placeholder { color: var(--faint); }
.side-switch { display: flex; align-items: center; gap: 10px; font-size: 12px; }

/* ---------- Footer ---------- */
.editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 24px;
  border-top: 1px solid var(--line);
  background: var(--panel);
}
.footer-info { display: flex; align-items: center; gap: 14px; }
.footer-actions { display: flex; gap: 8px; }

@media (max-width: 900px) {
  .editor-shell { flex-direction: column; }
  .editor-side { width: 100%; border-left: 0; border-top: 1px solid var(--line); }
  .side-inner { padding: 20px; }
  .block-fields { grid-template-columns: minmax(0, 1fr); }
  .stream-head { flex-direction: column; align-items: flex-start; }
  .editor-footer { flex-direction: column; align-items: stretch; }
  .footer-actions { justify-content: flex-end; }
}
.full-width { width: 100%; }
</style>
