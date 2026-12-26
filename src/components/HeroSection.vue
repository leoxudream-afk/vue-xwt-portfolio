<template>
  <section
    class="hero-section"
    id="home"
  >
    <div class="hero-media">
      <video
        ref="videoRef"
        :src="isMobile ? undefined : siteAssets.heroVideo"
        poster="/images/v7-poster.webp"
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
        <span v-if="siteAssets.brandNameImage" class="hero-brand-image">
          <img
            :src="imgSrc(siteAssets.brandNameImage)"
            :srcset="imgSrcSet(siteAssets.brandNameImage)"
            :data-original="siteAssets.brandNameImage"
            alt="品牌名称"
            @error="fallbackToOriginal"
          />
        </span>
        <span v-else>{{ siteAssets.brandName || 'XWT' }}</span>
        <span>政企 UI/UX 设计师</span>
      </h1>
      <p v-if="!siteAssets.heroSubtitleImage" class="hero-subtitle">
        {{ siteAssets.heroSubtitle || '业务系统 · 移动应用 · 数据可视化' }}
      </p>
      <img
        v-else
        class="hero-subtitle-image"
        :src="imgSrc(siteAssets.heroSubtitleImage)"
        :srcset="imgSrcSet(siteAssets.heroSubtitleImage)"
        :data-original="siteAssets.heroSubtitleImage"
        alt="首屏副标题"
        @error="fallbackToOriginal"
      />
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

    <div class="hero-controls">
      <button
        class="play-toggle"
        :aria-label="videoPaused ? '播放视频' : '暂停视频'"
        @click="togglePlay"
      >{{ videoPaused ? '▶' : '❚❚' }}</button>
      <button
        class="sound-toggle"
        @click="toggleSound"
        :aria-pressed="soundOn"
      >
        <span>{{ soundOn ? '关闭声音' : '开启声音' }}</span>
      </button>
    </div>

    <div
      class="reel"
      ref="galleryRef"
      role="region"
      aria-label="精选案例，左右方向键切换"
      tabindex="0"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
      @keydown.left.prevent="step(-1)"
      @keydown.right.prevent="step(1)"
      @keydown.home.prevent="stepTo(0)"
      @keydown.end.prevent="stepTo(works.length - 1)"
    >
      <a
        v-for="(work, index) in works"
        :key="work.id"
        class="tile"
        :class="{ center: index === currentNo - 1 }"
        :style="cardStyle(index)"
        :href="`#/work/${work.id}`"
        :aria-label="`${metaFor(work).title}，${metaFor(work).desc}，打开案例`"
        :aria-hidden="index === currentNo - 1 ? 'false' : 'true'"
        :tabindex="index === currentNo - 1 ? 0 : -1"
        @click.prevent="onCardClick(work, index)"
      >
        <div
          class="card-media"
          :data-no="metaFor(work).no"
          :data-en="metaFor(work).en"
          :data-title="metaFor(work).title"
          :data-desc="metaFor(work).desc"
        >
          <img
            :src="imgSrc(work.img)"
            :srcset="imgSrcSet(work.img)"
            sizes="(max-width: 768px) 69vw, 440px"
            :data-original="work.img"
            :alt="`${work.title}，${work.tags?.join('、') || '项目'}作品封面`"
            decoding="async"
            @error="fallbackToOriginal"
          />
          <div class="card-caption">
            <span>{{ metaFor(work).title }}</span>
            <small class="mono">{{ metaFor(work).desc }}</small>
          </div>
        </div>
      </a>

      <button class="prev" aria-label="上一案例" @click="step(-1)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <button class="next" aria-label="下一案例" @click="step(1)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5l7 7-7 7" /></svg>
      </button>
      <div class="meter" aria-hidden="true">
        <span>{{ formatCount(currentNo) }}</span>
        <i :style="{ '--progress': `${progress}%` }"></i>
        <span>{{ formatCount(totalWorks) }}</span>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { visibleWorks, siteAssets, stats } from '../data/portfolio.js'
import { prefersReducedMotion } from '../utils/motion.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const formatCount = (value) => String(value).padStart(2, '0')

const shouldAutoplay = computed(() => !prefersReducedMotion())
// 移动端不加载首屏视频，改用轻量封面帧（约 88KB），省下 2.1MB 流量
const isMobile = ref(typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches)

// 首屏轮播展示后台标记为“前台展示”的全部项目
const works = ref([...visibleWorks])
const v7Meta = {
  2: { no: '01', en: 'TOURISM', title: '智慧文旅', desc: '游客行程与运营看板' },
  3: { no: '02', en: 'MEDICAL', title: '医疗设备评审', desc: '申报、评分与归档' },
  5: { no: '03', en: 'FINANCE', title: '财务共享', desc: '报销、核算与审批' },
  6: { no: '04', en: 'QUALITY', title: '工程检测', desc: '样品流转与报告追踪' },
  7: { no: '05', en: 'FITNESS', title: '全民健身', desc: '活动报名与连续打卡' },
  8: { no: '06', en: 'HEALTH', title: '血压管理', desc: '日常记录与医生随访' },
  9: { no: '07', en: 'ALERT', title: '雷电预警', desc: '风险分级与预警通知' },
  10: { no: '08', en: 'CHARGE', title: '充电设施监管', desc: '全省总览到单桩定位' },
  11: { no: '09', en: 'PEOPLE', title: '干部管理', desc: '人员档案与考核记录' },
  12: { no: '10', en: 'UNION', title: '数智工会', desc: '会员服务与组织分析' },
  13: { no: '11', en: 'TREE', title: '义务植树', desc: '认领记录与养护台账' },
  14: { no: '12', en: 'WATER', title: '智慧水厂', desc: '工艺监测与分级告警' },
}
const metaFor = (work) =>
  v7Meta[work.id] || {
    no: String(work.id).padStart(2, '0'),
    en: 'CASE',
    title: work.title,
    desc: work.tags?.[0] || '',
  }
const resultBand = [
  `${works.value.length} 个案例作品`,
  '8 年设计经验',
  '大屏 / PC / 小程序',
]
const galleryRef = ref(null)
const pos = ref(0)
let targetPos = 0
let rafId = null
let tickPrev = 0
let autoTimer = null
let isHovering = false
let isDragging = false
let dragged = false
let dragStartX = 0
let dragStartPos = 0
let deadline = performance.now() + 4100

const totalWorks = computed(() => works.value.length)
const currentNo = computed(() => {
  const count = totalWorks.value
  if (!count) return 0
  return ((Math.round(pos.value) % count) + count) % count + 1
})
const progress = computed(() =>
  totalWorks.value ? (currentNo.value / totalWorks.value) * 100 : 0,
)
const deltaOf = (index, p = pos.value) => {
  const count = totalWorks.value
  if (!count) return 0
  return (((index - p + count / 2) % count) + count) % count - count / 2
}
const deltaTo = (index) => {
  const count = totalWorks.value
  if (!count) return 0
  return (((index - targetPos + count / 2) % count) + count) % count - count / 2
}

const cardWidth = () => {
  if (typeof window === 'undefined') return 274
  if (window.innerWidth <= 768) {
    return Math.min(Math.max(Math.min(window.innerWidth * 0.68, window.innerHeight * 0.36), 228), 310)
  }
  return Math.min(
    Math.max(Math.min(window.innerWidth * 0.28, window.innerHeight * 0.4), 274),
    440,
  )
}

const cardStyle = (index) => {
  const w = cardWidth()
  const small = typeof window !== 'undefined' && window.innerWidth <= 768
  const t = deltaOf(index)
  const d = Math.abs(t)
  const u = Math.min(d, 1)
  const x = Math.sign(t) * w * (1.035 * u + Math.max(0, d - 1) * (small ? 0.81 : 0.86))
  const y = w * 0.018 * Math.min(1.8, d)
  const angle = -Math.sign(t) * (u * 24 + Math.max(0, d - 1) * 5)
  const s = 1.02 - 0.15 * u - 0.06 * Math.max(0, d - 1)
  const viewport = typeof window === 'undefined' ? 1280 : window.innerWidth
  return {
    transform: `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) perspective(${w * 3.9}px) rotateY(${angle}deg) scale(${s})`,
    zIndex: 20 - Math.round(d * 2),
    opacity: Math.max(0.33, 1 - 0.195 * d),
    visibility: Math.abs(x) > viewport / 2 + w * 0.6 ? 'hidden' : 'visible',
  }
}

const tick = (now) => {
  const dt = Math.min(50, now - (tickPrev || now - 16))
  tickPrev = now
  pos.value += (targetPos - pos.value) * (1 - Math.exp(-dt / 79))
  if (Math.abs(pos.value - targetPos) < 0.002) {
    pos.value = targetPos
    rafId = null
    return
  }
  rafId = requestAnimationFrame(tick)
}
const animateTo = () => {
  if (prefersReducedMotion()) {
    if (rafId) cancelAnimationFrame(rafId)
    rafId = null
    pos.value = targetPos
    return
  }
  if (rafId) cancelAnimationFrame(rafId)
  tickPrev = 0
  rafId = requestAnimationFrame(tick)
}
const step = (direction) => {
  targetPos = Math.round(targetPos + direction)
  deadline = performance.now() + 4100
  animateTo()
}
const stepTo = (index) => step(deltaTo(index))

const videoRef = ref(null)
const soundOn = ref(false)
const videoPaused = ref(false)
const togglePlay = () => {
  const video = videoRef.value
  if (!video) return
  if (video.paused) {
    video.play()
    videoPaused.value = false
  } else {
    video.pause()
    videoPaused.value = true
  }
}
const toggleSound = () => {
  soundOn.value = !soundOn.value
  if (videoRef.value) videoRef.value.muted = !soundOn.value
}
const selectWork = (work) => {
  window.location.hash = `#/work/${work.id}`
}

const startAutoPlay = () => {
  if (autoTimer || prefersReducedMotion()) return
  autoTimer = setInterval(() => {
    if (!isDragging && !isHovering && !document.hidden && performance.now() > deadline) step(1)
  }, 150)
}
const stopAutoPlay = () => {
  if (autoTimer) clearInterval(autoTimer)
  autoTimer = null
  if (rafId) cancelAnimationFrame(rafId)
  rafId = null
}

const onCardClick = (work, index) => {
  if (dragged) return
  if (Math.abs(deltaOf(index)) > 0.01) {
    step(deltaOf(index))
    return
  }
  selectWork(work)
}
const onPointerDown = (e) => {
  if (e.target.closest('button')) return
  if (rafId) cancelAnimationFrame(rafId)
  rafId = null
  isDragging = true
  dragged = false
  dragStartX = e.clientX
  dragStartPos = pos.value
  deadline = performance.now() + 4100
  if (e.pointerType === 'touch' && galleryRef.value) galleryRef.value.setPointerCapture?.(e.pointerId)
}
const onPointerMove = (e) => {
  if (!isDragging) return
  const dx = e.clientX - dragStartX
  if (Math.abs(dx) > 5) dragged = true
  pos.value = dragStartPos - dx / cardWidth()
}
const onPointerUp = () => {
  if (!isDragging) return
  const change = pos.value - dragStartPos
  targetPos = Math.abs(change) > 0.15 && Math.abs(change) < 0.5
    ? Math.round(dragStartPos) + Math.sign(change)
    : Math.round(pos.value)
  isDragging = false
  animateTo()
  setTimeout(() => { dragged = false }, 50)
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
    linear-gradient(180deg, rgba(16, 16, 15, 0.34), rgba(16, 16, 15, 0.66)),
    url('/images/bg-gold-contours.webp') center right / cover no-repeat, var(--bg-base);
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
  background: var(--bg-base);
}
.hero-media video {
  position: relative;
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
    linear-gradient(90deg, rgba(16, 16, 15, 0.52), rgba(16, 16, 15, 0.1) 55%, rgba(197, 164, 107, 0.06)),
    linear-gradient(180deg, rgba(16, 16, 15, 0.4), rgba(16, 16, 15, 0.06) 42%, rgba(16, 16, 15, 0.56));
}
.hero-copy {
  z-index: 2;
  pointer-events: none;
  width: 100%;
  max-width: var(--container-max);
  padding-inline: var(--section-pad-x);
  box-sizing: border-box;
  position: absolute;
  top: clamp(24px, 8vh, 100px);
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
  font-size: clamp(44px, 5vw, 72px);
  line-height: 1.05;
  font-weight: 700;
  letter-spacing: -0.048em;
  white-space: nowrap;
  align-items: flex-start;
  color: #fff;
}
.hero-brand-image img {
  display: block;
  width: auto;
  height: 0.9em;
  max-width: 420px;
  object-fit: contain;
  object-position: left center;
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
.hero-subtitle-image {
  display: block;
  width: auto;
  max-width: min(560px, 80vw);
  height: auto;
  max-height: 72px;
  margin-top: 20px;
  object-fit: contain;
  object-position: left center;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.55));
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
  height: calc(var(--card-width) * 0.72);
  cursor: grab;
  touch-action: pan-y;
  overscroll-behavior: contain;
  outline: none;
  position: absolute;
  bottom: clamp(64px, 128px - 6vh, 110px);
  left: 0;
  perspective: 1600px;
  transform-style: preserve-3d;
}
.work-gallery:active {
  cursor: grabbing;
}
.work-card {
  position: absolute;
  left: 50%;
  top: 50%;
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
.hero-controls {
  position: absolute;
  right: max(56px, 50vw - 700px);
  top: 40px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 12px;
}
.play-toggle,
.sound-toggle {
  display: grid;
  place-items: center;
  height: 44px;
  border-radius: 25px;
  background: #090b1099;
  border: 1px solid rgba(255, 255, 255, 0.28);
  color: #fff;
  cursor: pointer;
  backdrop-filter: blur(10px);
  transition: color 0.22s, background-color 0.22s, border-color 0.22s;
}
.play-toggle {
  width: 44px;
  font-size: 13px;
}
.sound-toggle {
  padding: 0 18px;
  font-size: 13px;
  letter-spacing: 0.06em;
}
.play-toggle:hover,
.sound-toggle:hover {
  background: #e1c896;
  color: #111;
  border-color: #e1c896;
}

@media (max-width: 768px) {
  .hero-section {
    --card-width: clamp(213px, 69vw, 318px);
  }
  .gallery-track {
    padding: 0 20px;
  }
}
</style>
