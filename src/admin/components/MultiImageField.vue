<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  ImagePlus, UploadCloud, Images, X, Search, Check, LoaderCircle,
  GripVertical, ArrowLeft, ArrowRight, ZoomIn, Trash2,
} from '@lucide/vue'
import { api, readFileAsBase64, type MediaFile } from '../api'

const props = withDefaults(
  defineProps<{
    modelValue: string[]
    label?: string
    hint?: string
    max?: number
  }>(),
  { max: 20 },
)

const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const uploadProgress = ref({ done: 0, total: 0 })
const dragging = ref(false)
const dragIndex = ref<number | null>(null)
const libraryOpen = ref(false)
const library = ref<MediaFile[]>([])
const libraryKeyword = ref('')
const librarySelected = ref<string[]>([])
const previewIndex = ref<number | null>(null)

const images = computed(() => props.modelValue || [])

const filteredLibrary = computed(() =>
  library.value.filter((file) => !libraryKeyword.value || file.name.toLowerCase().includes(libraryKeyword.value.toLowerCase())),
)

function commit(list: string[]) {
  emit('update:modelValue', list.slice(0, props.max))
}

async function uploadFiles(files: File[]) {
  const valid = files.filter((file) => /^image\//i.test(file.type))
  if (!valid.length) return ElMessage.warning('请选择图片文件')
  const remaining = props.max - images.value.length
  if (remaining <= 0) return ElMessage.warning(`最多只能上传 ${props.max} 张图片`)
  const picked = valid.slice(0, remaining)
  if (valid.length > remaining) ElMessage.warning(`超出上限，仅上传前 ${remaining} 张`)

  uploading.value = true
  uploadProgress.value = { done: 0, total: picked.length }
  const uploaded: string[] = []
  try {
    for (const file of picked) {
      try {
        const data = await readFileAsBase64(file)
        const result = await api.uploadMedia(file.name, data)
        uploaded.push(result.path)
      } catch (error) {
        ElMessage.error(`${file.name}：${error instanceof Error ? error.message : '上传失败'}`)
      } finally {
        uploadProgress.value.done++
      }
    }
    if (uploaded.length) {
      commit([...images.value, ...uploaded])
      ElMessage.success(`已上传 ${uploaded.length} 张图片`)
    }
  } finally {
    uploading.value = false
  }
}

function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files?.length) uploadFiles(Array.from(input.files))
  input.value = ''
}

function onDrop(event: DragEvent) {
  dragging.value = false
  const files = Array.from(event.dataTransfer?.files || [])
  if (files.length) uploadFiles(files)
}

function removeAt(index: number) {
  commit(images.value.filter((_, i) => i !== index))
  if (previewIndex.value === index) previewIndex.value = null
}

function moveAt(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= images.value.length) return
  const next = [...images.value]
  const current = next[index]!
  next[index] = next[target]!
  next[target] = current
  commit(next)
}

function onDragStart(index: number) {
  dragIndex.value = index
}
function onDragOver(event: DragEvent, index: number) {
  event.preventDefault()
  if (dragIndex.value === null || dragIndex.value === index) return
  const next = [...images.value]
  const item = next[dragIndex.value]!
  next.splice(dragIndex.value, 1)
  next.splice(index, 0, item)
  dragIndex.value = index
  commit(next)
}
function onDragEnd() {
  dragIndex.value = null
}

async function openLibrary() {
  try {
    const all = await api.getMedia()
    library.value = all.filter((file) => /^image\//i.test(file.path) || /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.path))
    libraryKeyword.value = ''
    librarySelected.value = []
    libraryOpen.value = true
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '素材库加载失败')
  }
}

function toggleLibrary(path: string) {
  const idx = librarySelected.value.indexOf(path)
  if (idx >= 0) librarySelected.value.splice(idx, 1)
  else if (librarySelected.value.length < props.max - images.value.length) librarySelected.value.push(path)
  else ElMessage.warning(`最多还能选择 ${props.max - images.value.length} 张`)
}

function confirmLibrary() {
  if (!librarySelected.value.length) return ElMessage.warning('请先选择图片')
  const added = librarySelected.value.filter((path) => !images.value.includes(path))
  commit([...images.value, ...added])
  libraryOpen.value = false
  ElMessage.success(`已添加 ${added.length} 张图片`)
}

function openPreview(index: number) {
  previewIndex.value = index
}
function closePreview() {
  previewIndex.value = null
}
function previewMove(direction: -1 | 1) {
  if (previewIndex.value === null) return
  const target = previewIndex.value + direction
  if (target < 0 || target >= images.value.length) return
  previewIndex.value = target
}
</script>

<template>
  <div class="multi-image-field">
    <div class="field-header">
      <label v-if="label" class="field-label">{{ label }}</label>
      <span class="count mono">{{ images.length }} / {{ max }}</span>
    </div>

    <div class="image-grid">
      <div
        v-for="(path, index) in images"
        :key="`${index}-${path}`"
        class="image-card"
        :class="{ dragging: dragIndex === index }"
        draggable="true"
        @dragstart="onDragStart(index)"
        @dragover="onDragOver($event, index)"
        @dragend="onDragEnd"
      >
        <img :src="path" :alt="`${label || '图片'} ${index + 1}`" class="thumb" />
        <span class="index mono">{{ String(index + 1).padStart(2, '0') }}</span>
        <div class="card-actions">
          <button title="查看大图" @click.stop="openPreview(index)"><ZoomIn :size="13" /></button>
          <button title="左移" :disabled="index === 0" @click.stop="moveAt(index, -1)"><ArrowLeft :size="13" /></button>
          <button title="右移" :disabled="index === images.length - 1" @click.stop="moveAt(index, 1)"><ArrowRight :size="13" /></button>
          <button class="danger" title="移除" @click.stop="removeAt(index)"><Trash2 :size="13" /></button>
        </div>
        <GripVertical :size="14" class="grip" />
      </div>

      <button
        v-if="images.length < max"
        class="add-card"
        :class="{ dragging }"
        @click="fileInput?.click()"
        @dragenter.prevent="dragging = true"
        @dragover.prevent
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <UploadCloud :size="22" />
        <strong>上传图片</strong>
        <small>点击选择或多张拖拽</small>
      </button>
    </div>

    <div class="toolbar">
      <button class="tool-btn" :disabled="uploading || images.length >= max" @click="fileInput?.click()">
        <ImagePlus :size="14" /> 批量上传
      </button>
      <button class="tool-btn" :disabled="uploading || images.length >= max" @click="openLibrary">
        <Images :size="14" /> 从素材库选
      </button>
      <span v-if="hint" class="hint">{{ hint }}</span>
    </div>

    <div v-if="uploading" class="upload-status">
      <LoaderCircle :size="14" class="spin" />
      <span>正在上传 {{ uploadProgress.done }} / {{ uploadProgress.total }}</span>
      <div class="progress"><span :style="{ width: `${(uploadProgress.done / uploadProgress.total) * 100}%` }" /></div>
    </div>

    <input ref="fileInput" type="file" accept="image/*" multiple hidden @change="onPick" />

    <el-dialog v-model="libraryOpen" title="从素材库选择（可多选）" width="min(920px, 94vw)" top="6vh" destroy-on-close>
      <div class="library-toolbar">
        <div class="search-box">
          <Search :size="14" />
          <input v-model="libraryKeyword" placeholder="搜索文件名…" />
          <button v-if="libraryKeyword" @click="libraryKeyword = ''"><X :size="13" /></button>
        </div>
        <span class="chip mono">已选 {{ librarySelected.length }} 张</span>
      </div>
      <div class="library-grid">
        <button
          v-for="file in filteredLibrary"
          :key="file.path"
          class="lib-card"
          :class="{ selected: librarySelected.includes(file.path) }"
          @click="toggleLibrary(file.path)"
        >
          <img :src="file.path" :alt="file.name" class="lib-visual" />
          <span v-if="librarySelected.includes(file.path)" class="lib-check"><Check :size="13" /></span>
          <span class="lib-name truncate">{{ file.name }}</span>
        </button>
        <div v-if="!filteredLibrary.length" class="library-empty">暂无匹配的图片</div>
      </div>
      <template #footer>
        <button class="el-button el-button--small" @click="libraryOpen = false">取消</button>
        <button class="el-button el-button--primary el-button--small" @click="confirmLibrary">添加选中图片</button>
      </template>
    </el-dialog>

    <el-dialog
      :model-value="previewIndex !== null"
      title="图片预览"
      width="min(900px, 94vw)"
      top="6vh"
      destroy-on-close
      @update:model-value="closePreview"
    >
      <div v-if="previewIndex !== null" class="preview-stage">
        <img :src="images[previewIndex]" alt="预览" />
      </div>
      <template #footer>
        <div class="preview-nav">
          <button class="el-button el-button--small" :disabled="previewIndex === 0" @click="previewMove(-1)">上一张</button>
          <span class="mono">{{ (previewIndex ?? 0) + 1 }} / {{ images.length }}</span>
          <button class="el-button el-button--small" :disabled="previewIndex === images.length - 1" @click="previewMove(1)">下一张</button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.multi-image-field { display: block; }
.field-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.field-label { color: var(--muted); font-size: 12px; }
.count { color: var(--faint); font-size: 10px; }

.image-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.image-card {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--panel-2);
  cursor: grab;
}
.image-card.dragging { opacity: 0.5; }
.thumb { width: 100%; height: 100%; object-fit: cover; }
.index {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  font-size: 9px;
}
.grip { position: absolute; top: 6px; right: 6px; color: #ffffffaa; }
.card-actions {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  justify-content: center;
  gap: 4px;
  padding: 6px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.85));
  opacity: 0;
  transition: opacity 0.18s;
}
.image-card:hover .card-actions { opacity: 1; }
.card-actions button {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  cursor: pointer;
}
.card-actions button:disabled { opacity: 0.3; cursor: not-allowed; }
.card-actions button.danger:hover { border-color: var(--danger); color: var(--danger); }

.add-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  aspect-ratio: 4 / 3;
  border: 1px dashed var(--line-strong);
  border-radius: 9px;
  background: var(--panel-2);
  color: var(--faint);
  cursor: pointer;
  transition: border-color 0.18s, color 0.18s, background 0.18s;
}
.add-card:hover, .add-card.dragging { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
.add-card strong { font-size: 12px; font-weight: 500; }
.add-card small { font-size: 10px; }

.toolbar { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.tool-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 11px;
  border: 1px solid var(--line);
  border-radius: 7px;
  background: var(--panel-2);
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
  transition: border-color 0.18s, color 0.18s;
}
.tool-btn:hover:not(:disabled) { border-color: var(--accent-line); color: var(--accent); }
.tool-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.hint { margin-left: auto; color: var(--faint); font-size: 10px; }

.upload-status { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding: 9px 12px; border: 1px solid var(--accent-line); border-radius: 8px; background: var(--accent-soft); color: var(--accent); font-size: 11px; }
.progress { flex: 1; height: 3px; border-radius: 99px; background: var(--panel-3); overflow: hidden; }
.progress span { display: block; height: 100%; background: var(--accent); transition: width 0.18s; }

.library-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.search-box { display: flex; align-items: center; gap: 8px; width: 240px; height: 34px; padding: 0 10px; border: 1px solid var(--line); border-radius: 8px; color: var(--faint); }
.search-box input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text); font-size: 12px; }
.search-box button { display: grid; place-items: center; border: 0; background: transparent; color: var(--faint); }
.chip { padding: 5px 10px; border: 1px solid var(--line); border-radius: 99px; color: var(--muted); font-size: 11px; }
.library-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; max-height: 56vh; overflow-y: auto; }
.lib-card { position: relative; overflow: hidden; padding: 0; border: 1px solid var(--line); border-radius: 9px; background: var(--panel-2); text-align: left; }
.lib-card.selected { border-color: var(--accent); }
.lib-visual { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.lib-check { position: absolute; top: 6px; right: 6px; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--accent); color: #081000; }
.lib-name { display: block; padding: 7px 9px; color: var(--text); font-size: 11px; }
.library-empty { grid-column: 1 / -1; padding: 40px; color: var(--faint); text-align: center; font-size: 12px; }

.preview-stage { display: grid; place-items: center; min-height: 300px; max-height: 65vh; background: var(--panel-3); border-radius: 10px; overflow: hidden; }
.preview-stage img { max-width: 100%; max-height: 65vh; object-fit: contain; }
.preview-nav { display: flex; align-items: center; justify-content: center; gap: 16px; }
.preview-nav span { color: var(--muted); font-size: 11px; }

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 900px) {
  .image-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .library-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .image-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .library-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
