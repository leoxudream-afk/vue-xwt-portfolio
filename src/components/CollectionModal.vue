<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { X, ArrowUp, Link2, Check, ExternalLink, Download, ArrowUpRight } from '@lucide/vue'
import { smoothScroll } from '../utils/motion.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'
import { galleryWorks, portfolioCollections } from '../data/portfolio.js'
import { getAccessCodes, downloadCollectionPdf } from '../utils/portfolio-pdf.js'

const props = defineProps({
  collectionId: { type: String, default: '' },
})

const view = computed(
  () => portfolioCollections.find((item) => item.id === props.collectionId) || null,
)
const media = computed(() => view.value?.media || [])

const scrollRoot = ref(null)
const copied = ref(false)
const downloadOpen = ref(false)
const downloadPassword = ref('')
const downloadError = ref('')
const generating = ref(false)

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const visibleWorks = galleryWorks.filter((item) => item.visible !== false)
const relatedWorks = computed(() => visibleWorks.slice(0, 2))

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
  if (!getAccessCodes().has(code)) {
    downloadError.value = '口令不正确，请联系作者获取访问口令'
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
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const onKeydown = (event) => {
  if (downloadOpen.value && event.key === 'Escape') closeDownload()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <article v-if="view" class="zc-page">
    <div
      v-if="view.cover"
      class="zc-backdrop"
      :style="{ backgroundImage: `url(${view.cover})` }"
    ></div>
    <div class="zc-backdrop-shade"></div>

    <header class="zc-topbar">
      <a href="#/works/portfolio" class="zc-back">← 返回栏目</a>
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
          aria-label="复制链接"
          @click="copyLink"
        >
          <Check v-if="copied" :size="16" />
          <Link2 v-else :size="16" />
        </button>
        <a href="#/" class="zc-icon" title="返回首页" aria-label="返回首页">
          <X :size="18" />
        </a>
      </div>
    </header>

    <div ref="scrollRoot" class="zc-wrap">
      <section class="zc-intro">
        <p class="zc-kicker">
          {{ view.year }} {{ view.title }}
          <span class="zc-featured">FEATURED</span>
        </p>
        <h1>{{ view.title }}</h1>
        <p class="zc-line">{{ view.subtitle }}</p>
        <p class="zc-line zc-muted">{{ view.description }}</p>
        <div class="zc-meta">
          <span v-if="view.role">{{ view.role }}</span>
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
        <template v-for="(item, index) in media" :key="`${item.src}-${index}`">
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

          <div v-else class="zc-pdf">
            <iframe :src="`${item.src}#toolbar=1&navpanes=0`" :title="item.title" />
            <a :href="item.src" target="_blank" rel="noopener">
              在新窗口打开 <ExternalLink :size="12" />
            </a>
          </div>
        </template>
      </div>

      <section class="related-section">
        <header class="related-head">
          <p>NEXT PROJECTS</p>
          <h2>继续看后面两个项目</h2>
        </header>
        <div class="related-grid">
          <a
            v-for="item in relatedWorks"
            :key="item.id"
            :href="`#/work/${item.id}`"
            class="related-card"
          >
            <div class="related-thumb">
              <img
                :src="imgSrc(item.img)"
                :srcset="imgSrcSet(item.img)"
                sizes="(max-width: 768px) 94vw, 560px"
                :data-original="item.img"
                :alt="`${item.title}项目封面`"
                loading="lazy"
                decoding="async"
                @error="fallbackToOriginal"
              />
            </div>
            <div class="related-copy">
              <strong>{{ item.title }}</strong>
              <span>{{ item.year }} · {{ item.org || item.role || '项目详情' }}</span>
            </div>
            <ArrowUpRight :size="18" class="related-arrow" />
          </a>
        </div>
      </section>

      <footer class="zc-footer">
        <span>UI DESIGN BY XWT</span>
        <span>{{ view.titleEn }} · {{ view.year }}</span>
      </footer>
    </div>

    <button class="zc-top" title="回到顶部" @click="backToTop">
      <ArrowUp :size="17" />
    </button>

    <div v-if="downloadOpen" class="zc-download-mask" @click.self="closeDownload">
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
        <p class="zc-dialog-desc">
          该作品集仅供授权查看，请输入访问口令后下载《{{ view.title }}》。
        </p>
        <label class="zc-code-label" for="download-code">访问口令</label>
        <input
          id="download-code"
          v-model="downloadPassword"
          class="zc-code-input"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          maxlength="6"
          placeholder="请输入访问口令"
          :disabled="generating"
          autofocus
          @keyup.enter="submitDownload"
        />
        <p v-if="downloadError" class="zc-code-error">{{ downloadError }}</p>
        <button class="zc-download-btn" :disabled="generating" @click="submitDownload">
          {{ generating ? '正在准备下载…' : '确认下载' }}
        </button>
        <small class="zc-dialog-hint">如需获取访问口令，请联系作者。</small>
      </div>
    </div>
  </article>

  <section v-else class="zc-empty">
    <h1>没有找到该作品集</h1>
    <a href="#/works/portfolio">← 返回栏目</a>
  </section>
</template>

<style scoped>
.zc-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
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
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
  text-decoration: none;
}
.zc-back:hover {
  color: #c8ff00;
}
.zc-top-title {
  overflow: hidden;
  max-width: 50%;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.zc-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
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
.zc-icon {
  text-decoration: none;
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
.zc-intro {
  padding: 54px 0 30px;
}
.zc-kicker {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 18px;
  color: #c8ff00;
  font-family: var(--mono, monospace);
  font-size: 12px;
  font-weight: 600;
}
.zc-featured {
  padding: 3px 8px;
  border: 1px solid rgba(200, 255, 0, 0.4);
  border-radius: 99px;
  background: rgba(200, 255, 0, 0.1);
  font-size: 9px;
  letter-spacing: 0.1em;
}
.zc-intro h1 {
  margin: 0 0 16px;
  font-size: clamp(34px, 5vw, 62px);
  line-height: 1.1;
}
.zc-line {
  max-width: 760px;
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.9;
}
.zc-muted {
  color: rgba(255, 255, 255, 0.48);
  font-size: 13px;
}
.zc-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 22px;
}
.zc-meta span {
  padding: 5px 11px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 99px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 10px;
}
.zc-hero {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border-radius: 4px;
  background: #111;
}
.zc-hero img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.zc-media-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-top: 56px;
}
.zc-media {
  display: block;
  width: 100%;
  border-radius: 3px;
  background: #111;
}
.zc-pdf {
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 3px;
  background: #fff;
}
.zc-pdf iframe {
  display: block;
  width: 100%;
  height: min(78vh, 820px);
  border: 0;
}
.zc-pdf a {
  position: absolute;
  right: 16px;
  bottom: 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 13px;
  border-radius: 99px;
  background: #c8ff00;
  color: #081000;
  font-size: 11px;
  font-weight: 600;
}
.related-section {
  margin-top: 72px;
  padding-top: 34px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.related-head p {
  margin: 0 0 8px;
  color: #c8ff00;
  font-family: var(--mono, monospace);
  font-size: 11px;
  letter-spacing: 0.14em;
}
.related-head h2 {
  margin: 0 0 24px;
  font-size: 22px;
}
.related-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
.related-card {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr) 20px;
  align-items: center;
  gap: 16px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  color: #fff;
  text-decoration: none;
  transition: border-color 0.2s, transform 0.2s;
}
.related-card:hover {
  transform: translateY(-3px);
  border-color: rgba(200, 255, 0, 0.5);
}
.related-thumb {
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
  background: #111;
}
.related-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.related-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
}
.related-copy strong {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.related-copy span {
  color: rgba(255, 255, 255, 0.42);
  font-size: 11px;
}
.related-arrow {
  color: #c8ff00;
}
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
.zc-dialog-close:disabled {
  opacity: 0.4;
  cursor: default;
}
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
.zc-download-dialog h2 {
  margin: 0 0 8px;
  font-size: 18px;
}
.zc-dialog-desc {
  margin: 0 0 22px;
  color: rgba(255, 255, 255, 0.58);
  font-size: 12px;
  line-height: 1.7;
}
.zc-code-label {
  display: block;
  margin-bottom: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  text-align: left;
}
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
.zc-code-input:focus {
  border-color: #c8ff00;
}
.zc-code-error {
  margin: 10px 0 0;
  color: #ff8a8a;
  font-size: 11px;
  line-height: 1.6;
}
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
.zc-download-btn:disabled {
  cursor: default;
  opacity: 0.7;
}
.zc-dialog-hint {
  display: block;
  margin-top: 14px;
  color: rgba(255, 255, 255, 0.35);
  font-size: 10px;
  line-height: 1.6;
}
.zc-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 64px;
  padding-top: 26px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.35);
  font-family: var(--mono, monospace);
  font-size: 10px;
  letter-spacing: 0.08em;
}
.zc-top {
  position: fixed;
  right: 20px;
  bottom: 34px;
  z-index: 25;
}
.zc-empty {
  display: grid;
  min-height: 100vh;
  place-content: center;
  gap: 18px;
  background: #06080b;
  color: #fff;
  text-align: center;
}
.zc-empty a {
  color: #c8ff00;
  font-size: 13px;
}
@media (max-width: 768px) {
  .zc-intro {
    padding-top: 34px;
  }
  .zc-media-list {
    margin-top: 36px;
  }
  .zc-top {
    right: 12px;
    bottom: 18px;
  }
  .related-grid {
    grid-template-columns: 1fr;
  }
}
</style>
