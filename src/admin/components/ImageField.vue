<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ImagePlus, UploadCloud, Images, X, Search, Check, Video, LoaderCircle, FileText } from '@lucide/vue'
import { api, readFileAsBase64, type MediaFile } from '../api'

const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    hint?: string
    accept?: string
    video?: boolean
    pdf?: boolean
  }>(),
  { accept: 'image/*', video: false, pdf: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const dragging = ref(false)
const libraryOpen = ref(false)
const library = ref<MediaFile[]>([])
const libraryKeyword = ref('')

function kindOf(path: string) {
  if (/\.(mp4|webm|mov)$/i.test(path)) return 'video'
  if (/\.pdf$/i.test(path)) return 'pdf'
  return 'image'
}

const targetKind = computed(() => (props.pdf ? 'pdf' : props.video ? 'video' : 'image'))

const filteredLibrary = computed(() =>
  library.value.filter((file) => !libraryKeyword.value || file.name.toLowerCase().includes(libraryKeyword.value.toLowerCase())),
)

async function upload(file: File) {
  uploading.value = true
  try {
    const data = await readFileAsBase64(file)
    const result = await api.uploadMedia(file.name, data)
    emit('update:modelValue', result.path)
    ElMessage.success(`已上传并应用 ${result.path}`)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '上传失败')
  } finally {
    uploading.value = false
  }
}

function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) upload(file)
  input.value = ''
}

function onDrop(event: DragEvent) {
  dragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) upload(file)
}

async function openLibrary() {
  try {
    const all = await api.getMedia()
    library.value = all.filter((file) => kindOf(file.path) === targetKind.value)
    libraryKeyword.value = ''
    libraryOpen.value = true
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '素材库加载失败')
  }
}

function choose(file: MediaFile) {
  emit('update:modelValue', file.path)
  libraryOpen.value = false
  ElMessage.success('已选择素材')
}
</script>

<template>
  <div class="image-field">
    <label v-if="label" class="field-label">{{ label }}</label>

    <div
      class="picker"
      :class="{ dragging, filled: !!modelValue }"
      @click="fileInput?.click()"
      @dragenter.prevent="dragging = true"
      @dragover.prevent
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <img v-if="modelValue && !video && !pdf" :src="modelValue" :alt="label || '图片预览'" class="preview" />
      <video v-else-if="modelValue && video" :src="modelValue" class="preview" muted controls />
      <div v-else-if="modelValue && pdf" class="file-preview">
        <FileText :size="26" />
        <span class="truncate mono">{{ modelValue }}</span>
      </div>
      <div v-else class="placeholder">
        <component :is="pdf ? FileText : video ? Video : ImagePlus" :size="22" />
        <span>点击上传或拖拽文件到此处</span>
        <small class="mono">{{ accept }}</small>
      </div>
      <span v-if="uploading" class="overlay"><LoaderCircle :size="17" class="spin" /> 上传中…</span>
    </div>

    <div class="controls">
      <input
        class="path"
        :value="modelValue"
        placeholder="/images/…"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
      <button class="tool" title="上传文件" @click="fileInput?.click()"><UploadCloud :size="15" /></button>
      <button class="tool" title="从素材库选择" @click="openLibrary"><Images :size="15" /></button>
      <button v-if="modelValue" class="tool danger" title="清除" @click="emit('update:modelValue', '')"><X :size="15" /></button>
    </div>
    <p v-if="hint" class="field-hint">{{ hint }}</p>

    <input ref="fileInput" type="file" :accept="accept" hidden @change="onPick" />

    <el-dialog v-model="libraryOpen" title="从素材库选择" width="min(880px, 94vw)" top="7vh" destroy-on-close>
      <div class="library-toolbar">
        <div class="search-box">
          <Search :size="14" />
          <input v-model="libraryKeyword" placeholder="搜索文件名…" />
          <button v-if="libraryKeyword" @click="libraryKeyword = ''"><X :size="13" /></button>
        </div>
        <span class="chip mono">{{ filteredLibrary.length }} 个素材</span>
      </div>
      <div class="library-grid">
        <button
          v-for="file in filteredLibrary"
          :key="file.path"
          class="lib-card"
          :class="{ active: file.path === modelValue }"
          @click="choose(file)"
        >
          <span class="lib-media">
            <video v-if="kindOf(file.path) === 'video'" :src="file.path" muted class="lib-visual" />
            <span v-else-if="kindOf(file.path) === 'pdf'" class="lib-pdf"><FileText :size="24" /></span>
            <img v-else :src="file.path" :alt="file.name" class="lib-visual" />
            <Check v-if="file.path === modelValue" :size="16" class="lib-check" />
          </span>
          <span class="lib-name truncate">{{ file.name }}</span>
        </button>
        <div v-if="!filteredLibrary.length" class="library-empty">暂无匹配的素材</div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.image-field {
  display: block;
}

.picker {
  position: relative;
  display: grid;
  place-items: center;
  height: 160px;
  overflow: hidden;
  border: 1px dashed var(--line-strong);
  border-radius: 11px;
  background: var(--panel-2);
  cursor: pointer;
  transition: border-color 0.18s, background 0.18s;
}

.picker:hover,
.picker.dragging {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.picker.filled {
  border-style: solid;
}

.preview {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 8px;
}

.file-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 100%;
  padding: 16px;
  color: var(--accent);
}

.file-preview span {
  max-width: 100%;
  color: var(--muted);
  font-size: 10px;
}

.lib-pdf {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  color: var(--accent);
  background: var(--panel-3);
}

.placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  color: var(--faint);
  font-size: 12px;
}

.placeholder small {
  font-size: 10px;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(3, 8, 12, 0.78);
  color: var(--accent);
  font-size: 12px;
}

.controls {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.path {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  outline: 0;
  background: var(--el-fill-color-blank);
  color: var(--text);
  font-family: var(--mono);
  font-size: 11px;
  transition: box-shadow 0.18s;
}

.path:focus {
  box-shadow: 0 0 0 1px var(--accent) inset;
}

.tool {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: none;
  border: 1px solid var(--line);
  border-radius: var(--el-border-radius-base);
  background: var(--panel-2);
  color: var(--muted);
  transition: color 0.18s, border-color 0.18s;
}

.tool:hover {
  border-color: var(--accent-line);
  color: var(--accent);
}

.tool.danger:hover {
  border-color: rgba(255, 100, 112, 0.5);
  color: var(--danger);
}

.library-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 240px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--faint);
}

.search-box:focus-within {
  border-color: var(--accent);
}

.search-box input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font-size: 12px;
}

.search-box button {
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: var(--faint);
}

.library-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  max-height: 56vh;
  overflow-y: auto;
}

.lib-card {
  overflow: hidden;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--panel-2);
  color: var(--text);
  text-align: left;
}

.lib-card:hover,
.lib-card.active {
  border-color: var(--accent);
}

.lib-media {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--panel-3);
}

.lib-visual {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.lib-check {
  position: absolute;
  top: 7px;
  right: 7px;
  padding: 2px;
  border-radius: 50%;
  background: var(--accent);
  color: #081000;
}

.lib-name {
  display: block;
  padding: 8px 10px;
  font-size: 11px;
}

.library-empty {
  grid-column: 1 / -1;
  padding: 40px;
  color: var(--faint);
  text-align: center;
  font-size: 12px;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 700px) {
  .library-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
