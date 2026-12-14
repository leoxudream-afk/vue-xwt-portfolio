<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { X, ArrowUp, Link2, Check, ExternalLink } from '@lucide/vue'
import { smoothScroll } from '../utils/motion.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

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

function backToTop() {
  if (scrollRoot.value) smoothScroll(scrollRoot.value, { top: 0, behavior: 'smooth' })
}

const onKeydown = (event) => {
  if (!props.visible || event.key !== 'Escape') return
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

.zc-footer { display: flex; justify-content: space-between; gap: 16px; margin-top: 64px; padding-top: 26px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.35); font-family: var(--mono, monospace); font-size: 10px; letter-spacing: 0.08em; }
.zc-top { position: fixed; right: 20px; bottom: 34px; z-index: 25; }

@media (max-width: 768px) {
  .zc-intro { padding-top: 34px; }
  .zc-media-list { margin-top: 36px; }
  .zc-top { right: 12px; bottom: 18px; }
}
</style>
