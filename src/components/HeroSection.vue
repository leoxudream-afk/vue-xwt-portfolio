<template>
  <section
    class="hero-section"
    id="home"
  >
    <div class="hero-media">
      <video
        ref="videoRef"
        :src="isMobile ? undefined : siteAssets.heroVideo"
        :poster="isMobile ? '/hero-poster.jpg' : undefined"
        :autoplay="shouldAutoplay && !isMobile"
        preload="metadata"
        muted
        loop
        playsinline
      ></video>
    </div>
    <div class="hero-shade"></div>

    <div class="hero-copy">
      <h1>
        <span>XWT</span>
        <span>PORTFOLIO</span>
      </h1>
      <p>AI 赋能，简于设计，胜于效率。</p>
      <ul class="result-band">
        <li
          v-for="(item, index) in resultBand"
          :key="item"
        >
          <span v-if="index > 0" class="result-dot" aria-hidden="true">·</span>
          {{ item }}
        </li>
      </ul>
    </div>

    <button
      class="sound-toggle"
      @click="toggleSound"
      :aria-pressed="soundOn"
    >
      <span>{{ soundOn ? 'SOUND ON' : 'SOUND OFF' }}</span>
    </button>

    <div
      class="work-gallery"
      ref="galleryRef"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
    >
      <div
        class="gallery-track"
        :style="{ transform: `translateX(${offset}px)` }"
      >
        <figure
          v-for="work in works"
          :key="'a-' + work.id"
          class="work-card"
          tabindex="0"
          role="button"
          :aria-label="`查看作品：${work.title}`"
          @click="onCardClick(work)"
          @keydown.enter.prevent="selectWork(work)"
          @keydown.space.prevent="selectWork(work)"
        >
          <div class="card-media">
            <img
              :src="imgSrc(work.img)"
              :srcset="imgSrcSet(work.img)"
              sizes="(max-width: 768px) 140px, 200px"
              :data-original="work.img"
              :alt="`${work.title}，${work.tags?.join('、') || '项目'}作品封面`"
              decoding="async"
              @error="fallbackToOriginal"
            />
          </div>
          <figcaption class="card-caption">
            <span>{{ work.title }}</span>
            <small class="mono">{{ work.year }}</small>
          </figcaption>
        </figure>
        <figure
          v-for="work in works"
          :key="'b-' + work.id"
          class="work-card"
          tabindex="0"
          role="button"
          :aria-label="`查看作品：${work.title}`"
          @click="onCardClick(work)"
          @keydown.enter.prevent="selectWork(work)"
          @keydown.space.prevent="selectWork(work)"
        >
          <div class="card-media">
            <img
              :src="imgSrc(work.img)"
              :srcset="imgSrcSet(work.img)"
              sizes="(max-width: 768px) 140px, 200px"
              :data-original="work.img"
              :alt="`${work.title}，${work.tags?.join('、') || '项目'}作品封面`"
              loading="lazy"
              decoding="async"
              @error="fallbackToOriginal"
            />
          </div>
          <figcaption class="card-caption">
            <span>{{ work.title }}</span>
            <small class="mono">{{ work.year }}</small>
          </figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { galleryWorks, siteAssets, stats } from '../data/portfolio.js'
import { prefersReducedMotion } from '../utils/motion.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const shouldAutoplay = computed(() => !prefersReducedMotion())
// 移动端不加载首屏视频，改用轻量封面帧（约 88KB），省下 2.1MB 流量
const isMobile = ref(typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches)

const works = ref(galleryWorks.filter((work) => work.visible !== false))
// 结果带：只用已有事实（案例数来自数据，年限/项目数来自 stats），不编造数字
const resultBand = [
  `${works.value.length} 个精选案例`,
  ...stats.slice(0, 2).map((s) => `${s.num}${s.unit} ${s.label}`),
]
const offset = ref(0)
const galleryRef = ref(null)

const videoRef = ref(null)
const soundOn = ref(false)

let autoTimer = null
let isHovering = false
const AUTO_SPEED = 0.5

let isDragging = false
let startX = 0
let startOffset = 0

const toggleSound = () => {
  soundOn.value = !soundOn.value
  if (videoRef.value) {
    videoRef.value.muted = !soundOn.value
  }
}

const selectWork = (work) => {
  window.location.hash = `#/work/${work.id}`
}

const startAutoPlay = () => {
  if (autoTimer || prefersReducedMotion()) return
  autoTimer = setInterval(() => {
    if (isHovering || isDragging) return
    offset.value -= AUTO_SPEED
    const track = galleryRef.value?.querySelector('.gallery-track')
    if (track) {
      const groupWidth = track.scrollWidth / 2
      if (Math.abs(offset.value) >= groupWidth) {
        offset.value = 0
      }
    }
  }, 16)
}

const stopAutoPlay = () => {
  if (autoTimer) {
    clearInterval(autoTimer)
    autoTimer = null
  }
}

let dragged = false

const onCardClick = (work) => {
  if (dragged) return
  selectWork(work)
}
const onPointerDown = (e) => {
  isDragging = true
  dragged = false
  startX = e.clientX
  startOffset = offset.value
  if (e.pointerType === 'touch' && galleryRef.value) {
    galleryRef.value.setPointerCapture?.(e.pointerId)
  }
}
const onPointerMove = (e) => {
  if (!isDragging) return
  const delta = e.clientX - startX
  if (Math.abs(delta) > 5) dragged = true
  offset.value = startOffset + delta
}
const onPointerUp = () => {
  isDragging = false
  setTimeout(() => { dragged = false }, 0)
}

const onMouseEnter = () => {
  isHovering = true
}
const onMouseLeave = () => {
  isHovering = false
}

const onResize = () => {
  isMobile.value = window.matchMedia('(max-width: 768px)').matches
}

onMounted(() => {
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('resize', onResize)
  if (galleryRef.value) {
    galleryRef.value.addEventListener('pointerdown', onPointerDown)
  }
  startAutoPlay()
})

onUnmounted(() => {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('resize', onResize)
  if (galleryRef.value) {
    galleryRef.value.removeEventListener('pointerdown', onPointerDown)
  }
  stopAutoPlay()
})
</script>

<style scoped>
.hero-section {
  --card-width: clamp(140px, 12vw, 200px);
  background:
    linear-gradient(180deg, rgba(16, 16, 15, 0.5), rgba(16, 16, 15, 0.82)),
    url('/images/bg-gold-contours.webp') center / cover no-repeat, var(--bg-base);
  position: relative;
  width: 100%;
  height: 94vh;
  min-height: 700px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
}
.hero-media {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background: url('/images/bg-gold-contours.webp') center / cover no-repeat;
}
.hero-media video {
  object-fit: cover;
  object-position: center 48%;
  width: 100%;
  height: 100%;
  display: block;
  transform: scale(1.006);
}
/* 视频上叠加暖石墨遮罩，统一首屏素材与整站暖色系，同时保证文字可读 */
.hero-shade {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    linear-gradient(90deg, rgba(16, 16, 15, 0.58), rgba(16, 16, 15, 0.16) 55%, rgba(197, 164, 107, 0.06)),
    linear-gradient(180deg, rgba(16, 16, 15, 0.5), rgba(16, 16, 15, 0.1) 42%, rgba(16, 16, 15, 0.64));
}
.hero-copy {
  z-index: 2;
  pointer-events: none;
  width: 100%;
  max-width: var(--container-max);
  padding-inline: var(--section-pad-x);
  box-sizing: border-box;
  position: absolute;
  top: 24vh;
  left: 50%;
  transform: translate(-50%);
}
.hero-copy h1 {
  display: flex;
  font-family:
    DIN Condensed,
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  text-shadow:
    0 2px 3px #000000b8,
    0 12px 34px #00000075;
  flex-direction: column;
  font-size: clamp(48px, 5.2vw, 140px);
  line-height: 0.88;
  font-weight: 800;
  letter-spacing: -0.018em;
  white-space: nowrap;
  align-items: flex-start;
  color: #fff;
}
.hero-copy p {
  margin-top: 24px;
  color: #fffffff5;
  letter-spacing: 0.06em;
  text-shadow:
    0 1px 2px #000000db,
    0 7px 22px #00000094;
  font-size: clamp(15px, 1.05vw, 19px);
}
.result-band {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;
  color: #ffffffe0;
  font-size: clamp(12px, 0.85vw, 14px);
  letter-spacing: 0.04em;
  text-shadow: 0 1px 3px #000000cc;
}
.result-band li {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.result-dot {
  color: var(--accent);
  font-weight: 700;
}

.work-gallery {
  z-index: 10;
  width: 100%;
  height: auto;
  cursor: grab;
  touch-action: pan-y;
  overscroll-behavior: contain;
  outline: none;
  position: absolute;
  bottom: clamp(24px, 2.7vh, 36px);
  left: 0;
  perspective: 1200px;
}
.work-gallery:active {
  cursor: grabbing;
}
.gallery-track {
  display: flex;
  gap: var(--grid-gap);
  padding: 0 40px;
  will-change: transform;
}
.work-card {
  position: relative;
  isolation: isolate;
  flex-shrink: 0;
  width: var(--card-width);
  border-radius: clamp(10px, 1vw, 14px);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s, opacity 0.35s;
  cursor: pointer;
  opacity: 0.9;
  background: var(--bg-card);
  box-shadow:
    0 14px 34px rgba(0, 0, 0, 0.42),
    0 2px 8px rgba(0, 0, 0, 0.3);
  transform: rotateY(-3deg) rotateX(1.5deg) translateZ(0);
  transform-style: preserve-3d;
}
.work-card::before {
  content: '';
  position: absolute;
  inset: 10px -8px -10px 8px;
  z-index: -1;
  border-radius: inherit;
  background: rgba(0, 0, 0, 0.5);
  filter: blur(14px);
  transition: opacity 0.35s, transform 0.35s;
}
.work-card::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    inset 0 -20px 34px rgba(0, 0, 0, 0.2);
  pointer-events: none;
}
.work-card:hover {
  opacity: 1;
  background: var(--card-hover);
  transform: translateY(-10px) rotateY(0deg) rotateX(0deg) translateZ(26px) scale(1.015);
  box-shadow:
    0 26px 54px rgba(0, 0, 0, 0.55),
    0 8px 18px rgba(0, 0, 0, 0.35);
}
.work-card:hover::before {
  opacity: 0.8;
  transform: translateY(10px) scale(0.97);
}
.card-media {
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  border-radius: clamp(10px, 1vw, 14px) clamp(10px, 1vw, 14px) 0 0;
  background: var(--surface-2);
}
.card-media::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.14), transparent 38%, rgba(0, 0, 0, 0.16));
  pointer-events: none;
}
.work-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: left top;
  transform-origin: left top;
  transition: transform 0.4s;
}
.work-card:hover img {
  transform: scale(1.05);
}
.card-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 0 0 clamp(10px, 1vw, 14px) clamp(10px, 1vw, 14px);
  background: var(--surface-2);
  color: #fff;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
}
.card-caption span {
  overflow: hidden;
  font-size: 11px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-caption small {
  flex: none;
  color: var(--accent);
  font-size: 11px;
}

/* 视频上按钮：固定深底白字，任何主题下都清晰 */
.sound-toggle {
  position: absolute;
  right: max(56px, 50vw - 700px);
  top: 40px;
  z-index: 3;
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.38);
  border: 1px solid rgba(255, 255, 255, 0.28);
  color: #fff;
  font-size: 12px;
  letter-spacing: 2px;
  cursor: pointer;
  backdrop-filter: blur(10px);
  transition:
    color 0.22s,
    background-color 0.22s,
    border-color 0.22s;
  max-width: 168px;
  height: 40px;
  border-radius: 20px;
}
.sound-toggle:hover {
  background: var(--accent);
  color: #000;
  border-color: var(--accent);
}

@media (max-width: 768px) {
  .hero-section {
    --card-width: clamp(120px, 36vw, 170px);
  }
  .gallery-track {
    padding: 0 20px;
  }
}
</style>
