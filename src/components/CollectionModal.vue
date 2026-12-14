<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { X, ArrowUp, Link2, Check, ExternalLink, Download } from '@lucide/vue'
import { smoothScroll } from '../utils/motion.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'
import { beijingDateCodes, downloadCollectionPdf } from '../utils/portfolio-pdf.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const props = defineProps({
  visible: { type: Boolean, default: false },
  collection: { type: Object, default: null },
})
const emit = defineEmits(['close'])

const scrollRoot = ref(null)
const copied = ref(false)
const view = ref(null)
const downloadOpen = ref(false)
const downloadPassword = ref('')
const downloadError = ref('')
const generating = ref(false)

const media = computed(() => view.value?.media || [])

function clone(value) {
  return value ? JSON.parse(JSON.stringify(value)) : null
}

watch(() => props.collection, (value) => {
  view.value = clone(value)
}, { immediate: true })

watch(() => props.visible, (value) => {
  document.body.style.overflow = value ? 'hidden' : ''
  if (!value) return
  copied.value = false
  downloadOpen.value = false
  downloadError.value = ''
  downloadPassword.value = ''
  generating.value = false
  view.value = clone(props.collection)
  requestAnimationFrame(() => {
    if (scrollRoot.value) scrollRoot.value.scrollTop = 0
  })
})

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    copied.value = false
  }
}

function openDownload() {
  downloadOpen.value = true
  downloadPassword.value = ''
  downloadError.value = ''
}

function closeDownload() {
  if (generating.value) return
  downloadOpen.value = false
}

async function submitDownload() {
  if (generating.value) return
  const code = downloadPassword.value.trim()
  if (!beijingDateCodes().has(code)) {
    downloadError.value = '口令不正确，请输入北京时间今天的月份 + 日期，例如 12 月 14 日为 1214'
    return
  }
  downloadError.value = ''
  generating.value = true
  try {
    await downloadCollectionPdf(view.value)
    downloadOpen.value = false
  } catch (error) {
    downloadError.value = error instanceof Error ? error.message : 'PDF 下载失败，请稍后重试'
  } finally {
    generating.value = false
  }
}

function backToTop() {
  if (scrollRoot.value) smoothScroll(scrollRoot.value, { top: 0, behavior: 'smooth' })
}

const onKeydown = (event) => {
  if (!props.visible || event.key !== 'Escape') return
  if (downloadOpen.value) {
    closeDownload()
    return
  }
  emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div
    v-if="visible && view"
    ref="scrollRoot"
    class="zc-page"
    role="dialog"
    aria-modal="true"
    :aria-label="view.title || '作品集详情'"
  >
    <div
      v-if="view.cover"
      class="zc-backdrop"
      :style="{ backgroundImage: `url(${view.cover})` }"
    ></div>
    <div class="zc-backdrop-shade"></div>

    <header class="zc-topbar">
      <button
        class="zc-back"
        @click="emit('close')"
      >
        <span>←</span> 返回栏目
      </button>
      <span class="zc-top-title">{{ view.title }}</span>
      <div class="zc-top-actions">
        <button
          class="zc-icon"
          title="下载作品集 PDF"
          aria-label="下载作品集 PDF"
          @click="openDownload"
        >
          <Download :size="16" />
        </button>
        <button
          class="zc-icon"
          title="复制链接"
          @click="copyLink"
        >
          <Check v-if="copied" :size="16" />
          <Link2 v-else :size="16" />
        </button>
        <button
          class="zc-icon"
          title="关闭"
          @click="emit('close')"
        >
          <X :size="18" />
        </button>
      </div>
    </header>

    <div class="zc-wrap">
      <section class="zc-intro">
        <p class="zc-kicker">
          {{ view.year }} {{ view.title }}
          <span class="zc-featured">FEATURED</span>
        </p>
        <p class="zc-line">{{ view.subtitle }}</p>
        <p class="zc-line zc-muted">{{ view.description }}</p>
        <div class="zc-meta">
          <span>{{ view.role }}</span>
          <span v-for="tag in view.tags" :key="tag">{{ tag }}</span>
        </div>
      </section>

      <div class="zc-hero">
        <img
          :src="imgSrc(view.cover)"
          :srcset="imgSrcSet(view.cover)"
          sizes="92vw"
          :data-original="view.cover"
          :alt="`${view.title}作品集封面`"
          decoding="async"
          @error="fallbackToOriginal"
        />
      </div>

      <div class="zc-media-list">
        <template
          v-for="(item, index) in media"
          :key="`${item.src}-${index}`"
        >
          <img
            v-if="item.type === 'image'"
            :src="imgSrc(item.src)"
            :srcset="imgSrcSet(item.src)"
            sizes="92vw"
            :data-original="item.src"
            :alt="`${item.title || view.title} - 作品集第 ${index + 1} 项`"
            class="zc-media"
            loading="lazy"
            decoding="async"
            @error="fallbackToOriginal"
          />

          <video
            v-else-if="item.type === 'video'"
            :src="item.src"
            :poster="item.poster"
            class="zc-media"
            controls
            playsinline
          ></video>

          <div
            v-else
            class="zc-pdf"
          >
            <iframe
              :src="`${item.src}#toolbar=1&navpanes=0`"
              :title="item.title"
            />
            <a
              :href="item.src"
              target="_blank"
              rel="noopener"
            >在新窗口打开 <ExternalLink :size="12" /></a>
          </div>
        </template>
      </div>

      <footer class="zc-footer">
        <span>UI DESIGN BY XWT</span>
        <span>{{ view.titleEn }} · {{ view.year }}</span>
      </footer>
    </div>

    <button
      class="zc-top"
      title="回到顶部"
      @click="backToTop"
    >
      <ArrowUp :size="17" />
    </button>

    <div
      v-if="downloadOpen"
      class="zc-download-mask"
      @click.self="closeDownload"
    >
      <div
        class="zc-download-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="下载作品集 PDF"
      >
        <button
          class="zc-dialog-close"
          title="关闭"
          :disabled="generating"
          @click="closeDownload"
        >
          <X :size="16" />
        </button>
        <div class="zc-dialog-icon"><Download :size="20" /></div>
        <h2>下载作品集 PDF</h2>
        <p class="zc-dialog-desc">请输入今日口令后下载《{{ view.title }}》完整作品集。</p>
        <label class="zc-code-label" for="download-code">北京时间日期口令</label>
        <input
          id="download-code"
          v-model="downloadPassword"
          class="zc-code-input"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          maxlength="4"
          placeholder="例如 1214"
          :disabled="generating"
          autofocus
          @keyup.enter="submitDownload"
        />
        <p v-if="downloadError" class="zc-code-error">{{ downloadError }}</p>
        <button
          class="zc-download-btn"
          :disabled="generating"
          @click="submitDownload"
        >
          {{ generating ? '正在准备下载…' : '确认下载' }}
        </button>
        <small class="zc-dialog-hint">口令按北京时间月份 + 日期生成，每天 00:00 自动更换。</small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.zc-page {
  position: fixed;
  inset: 0;
  z-index: 300;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: #06080b;
  color: #fff;
}

.zc-backdrop {
  position: fixed;
  inset: -40px;
  z-index: 0;
  background-size: cover;
  background-position: center;
  filter: blur(60px) saturate(1.2) brightness(0.5);
  opacity: 0.5;
  transform: scale(1.1);
  pointer-events: none;
}
.zc-backdrop-shade {
  position: fixed;
  inset: 0;
  z-index: 0;
  background: linear-gradient(180deg, rgba(3, 8, 14, 0.7), rgba(3, 8, 14, 0.88) 60%, #06080b);
  pointer-events: none;
}

.zc-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  padding: 0 clamp(16px, 4vw, 48px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(6, 8, 11, 0.78);
  backdrop-filter: blur(14px);
}

.zc-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
  cursor: pointer;
}

.zc-back:hover { color: #c8ff00; }

.zc-top-title {
  overflow: hidden;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zc-top-actions { display: flex; align-items: center; gap: 8px; }

.zc-icon,
.zc-top {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.75);
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background 0.2s;
}

.zc-icon:hover,
.zc-top:hover {
  border-color: #c8ff00;
  background: rgba(200, 255, 0, 0.12);
  color: #c8ff00;
}

.zc-wrap {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: var(--container-max, 1480px);
  margin: 0 auto;
  padding: 0 var(--section-pad-x, clamp(20px, 5vw, 72px)) 80px;
}

.zc-intro { padding: 54px 0 30px; }

.zc-kicker {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 18px;
  font-family: var(--mono, monospace);
  font-size: 12px;
  font-weight: 600;
  color: #c8ff00;
}

.zc-featured {
  padding: 3px 8px;
  border: 1px solid rgba(200, 255, 0, 0.4);
  border-radius: 99px;
  background: rgba(200, 255, 0, 0.1);
  font-size: 9px;
  letter-spacing: 0.1em;
}

.zc-line { max-width: 760px; margin: 0 0 12px; font-size: 14px; line-height: 1.9; }
.zc-muted { color: rgba(255, 255, 255, 0.48); font-size: 13px; }

.zc-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 22px; }

.zc-meta span {
  padding: 5px 11px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 99px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 10px;
}

.zc-hero {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 4px;
  background: #111;
}

.zc-hero img { width: 100%; height: 100%; object-fit: cover; }

.zc-media-list { display: flex; flex-direction: column; gap: 24px; margin-top: 56px; }
.zc-media { display: block; width: 100%; border-radius: 3px; background: #111; }

.zc-pdf { position: relative; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 3px; background: #fff; }
.zc-pdf iframe { display: block; width: 100%; height: min(78vh, 820px); border: 0; }
.zc-pdf a { position: absolute; right: 16px; bottom: 16px; display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px; border-radius: 99px; background: #c8ff00; color: #081000; font-size: 11px; font-weight: 600; }

.zc-download-mask {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(2, 5, 9, 0.78);
  backdrop-filter: blur(8px);
}
.zc-download-dialog {
  position: relative;
  width: min(420px, 100%);
  padding: 28px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 16px;
  background: #0b1219;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5);
  text-align: center;
}
.zc-dialog-close {
  position: absolute;
  top: 12px;
  right: 12px;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
}
.zc-dialog-close:disabled { opacity: 0.4; cursor: default; }
.zc-dialog-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: 0 auto 14px;
  border-radius: 12px;
  background: rgba(200, 255, 0, 0.12);
  color: #c8ff00;
}
.zc-download-dialog h2 { margin: 0 0 8px; font-size: 18px; }
.zc-dialog-desc { margin: 0 0 22px; color: rgba(255, 255, 255, 0.58); font-size: 12px; line-height: 1.7; }
.zc-code-label { display: block; margin-bottom: 8px; color: rgba(255, 255, 255, 0.7); font-size: 11px; text-align: left; }
.zc-code-input {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 9px;
  outline: 0;
  background: rgba(255, 255, 255, 0.04);
  color: #fff;
  font-family: var(--mono, monospace);
  font-size: 16px;
  letter-spacing: 0.16em;
  text-align: center;
}
.zc-code-input:focus { border-color: #c8ff00; }
.zc-code-error { margin: 10px 0 0; color: #ff8a8a; font-size: 11px; line-height: 1.6; }
.zc-download-btn {
  width: 100%;
  margin-top: 18px;
  padding: 12px;
  border: 0;
  border-radius: 9px;
  background: #c8ff00;
  color: #081000;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.zc-download-btn:disabled { cursor: default; opacity: 0.7; }
.zc-dialog-hint { display: block; margin-top: 14px; color: rgba(255, 255, 255, 0.35); font-size: 10px; line-height: 1.6; }

.zc-footer { display: flex; justify-content: space-between; gap: 16px; margin-top: 64px; padding-top: 26px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.35); font-family: var(--mono, monospace); font-size: 10px; letter-spacing: 0.08em; }
.zc-top { position: fixed; right: 20px; bottom: 34px; z-index: 25; }

@media (max-width: 768px) {
  .zc-intro { padding-top: 34px; }
  .zc-media-list { margin-top: 36px; }
  .zc-top { right: 12px; bottom: 18px; }
}
</style>
