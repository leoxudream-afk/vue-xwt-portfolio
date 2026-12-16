<template>
  <section
    class="works-section"
    id="works"
  >
    <div class="section-inner">
      <header class="section-heading">
        <div class="heading-copy">
          <p>个人作品</p>
          <h2>Personal Works <span>↘</span></h2>
        </div>
        <div class="carousel-nav">
          <button aria-label="上一组" :disabled="atStart" @click="prev"><ChevronLeft :size="18" /></button>
          <button aria-label="下一组" :disabled="atEnd" @click="next"><ChevronRight :size="18" /></button>
        </div>
      </header>

      <div
        ref="track"
        class="works-grid"
      >
        <a
          v-for="(work, index) in works"
          :key="work.id"
          :href="`#/works/${work.category}`"
          class="work-card"
          :class="{ active: activeId === work.id, featured: work.featured }"
          :aria-label="`查看栏目：${work.title}，${work.desc}`"
          @click="handleCardClick(work)"
          @focus="current = index"
        >
          <div class="cover">
            <img
              :src="imgSrc(work.img)"
              :srcset="imgSrcSet(work.img)"
              sizes="(max-width: 768px) 82vw, 460px"
              :data-original="work.img"
              :alt="`${work.tag}封面，${work.title}`"
              loading="lazy"
              decoding="async"
              @error="fallbackToOriginal"
            />
            <span>{{ work.id }}</span>
            <span v-if="work.featured" class="featured-badge">★ 优先展示</span>
            <span class="enter-hint">查看栏目 ↗</span>
          </div>

          <div class="copy">
            <p>{{ work.tag }}</p>
            <div class="title-line">
              <h3>{{ work.title }}</h3>
              <span class="title-arrow" aria-hidden="true">↗</span>
            </div>
            <small>{{ work.desc }}</small>
          </div>
        </a>
      </div>

      <div
        class="carousel-dots"
        role="tablist"
        aria-label="作品导航"
      >
        <button
          v-for="(work, index) in works"
          :key="work.id"
          role="tab"
          :aria-selected="current === index"
          :aria-label="`第 ${index + 1} 项：${work.title}`"
          :class="{ active: current === index }"
          @click="goTo(index)"
        ></button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { personalWorks, workCategories } from '../data/portfolio.js'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { smoothScroll } from '../utils/motion.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

// 优先展示的入口排到最前，并作为默认选中项
const visibleCategoryIds = new Set(workCategories.filter((item) => item.visible !== false).map((item) => item.id))
const works = [...personalWorks]
  .filter((item) => visibleCategoryIds.has(item.category))
  .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
const activeId = ref(works[0]?.id ?? '')
const track = ref(null)
const current = ref(0)

const atStart = computed(() => current.value <= 0)
const atEnd = computed(() => current.value >= works.length - 1)

function goTo(index) {
  const el = track.value
  if (!el) return
  const cards = el.querySelectorAll('.work-card')
  if (!cards.length) return
  const nextIndex = Math.max(0, Math.min(index, cards.length - 1))
  const card = cards[nextIndex]
  if (!card) return
  current.value = nextIndex
  const target = card.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft
  const max = el.scrollWidth - el.clientWidth
  smoothScroll(el, { left: Math.max(0, Math.min(target, max)), behavior: 'smooth' })
}

function next() { goTo(current.value + 1) }
function prev() { goTo(current.value - 1) }

let scrollTimer = null
const onScroll = () => {
  const el = track.value
  if (!el) return
  clearTimeout(scrollTimer)
  scrollTimer = setTimeout(() => {
    const cards = [...el.querySelectorAll('.work-card')]
    const center = el.scrollLeft + el.clientWidth / 2
    let nearest = 0
    let minDist = Infinity
    cards.forEach((card, index) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2
      const dist = Math.abs(cardCenter - center)
      if (dist < minDist) { minDist = dist; nearest = index }
    })
    current.value = nearest
  }, 80)
}

onMounted(() => {
  const el = track.value
  if (el) {
    el.scrollTo({ left: 0, behavior: 'auto' })
    el.addEventListener('scroll', onScroll, { passive: true })
  }
  current.value = 0
})

onUnmounted(() => {
  const el = track.value
  if (el) el.removeEventListener('scroll', onScroll)
  clearTimeout(scrollTimer)
})

const handleCardClick = (work) => {
  activeId.value = work.id
  const index = works.findIndex((item) => item.id === work.id)
  if (index >= 0) current.value = index
  window.location.hash = `#/works/${work.category}`
}
</script>

<style scoped>
.works-section {
  padding: var(--section-pad-y) var(--section-pad-x);
  background:
    linear-gradient(180deg, rgba(16, 16, 15, 0.9), rgba(16, 16, 15, 0.96)),
    url('/images/bg-matte-gold.webp') center / cover no-repeat, var(--bg-base);
}

.section-inner {
  flex-direction: column;
  width: 100%;
  max-width: var(--container-max);
  min-height: auto;
  margin: 0 auto;
  display: flex;
}

.section-heading {
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--section-head-gap);
  display: flex;
}
.heading-copy {
  flex-direction: column-reverse;
  align-items: flex-start;
  display: flex;
}
.section-heading p {
  color: var(--text-sub);
  letter-spacing: 0.12em;
  margin: 8px 0 0;
  font-size: 14px;
}
.carousel-nav {
  display: flex;
  gap: 8px;
  padding-bottom: 6px;
}
.carousel-nav button {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--border-weak);
  border-radius: 999px;
  background: transparent;
  color: var(--text-sub);
  cursor: pointer;
  transition:
    border-color 0.25s,
    color 0.25s,
    background 0.25s;
}
.carousel-nav button:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent-fg);
}
.carousel-nav button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.section-heading h2 {
  color: var(--text-main);
  letter-spacing: -0.045em;
  white-space: nowrap;
  margin: 0;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: clamp(42px, 4.4vw, 72px);
  font-weight: 300;
  line-height: 0.95;
}
.section-heading h2 span {
  color: var(--accent-fg);
  margin-left: 9px;
  font-size: 0.42em;
  display: inline-block;
  transform: translateY(-0.08em);
}

.works-grid {
  flex: 1;
  display: flex;
  gap: var(--grid-gap);
  min-height: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding: 8px 0 24px;
  /* 右侧渐隐：让露出的下一张卡片文字淡出，避免竖排碎字感 */
  -webkit-mask-image: linear-gradient(to right, #000 0%, #000 92%, transparent 100%);
  mask-image: linear-gradient(to right, #000 0%, #000 92%, transparent 100%);
}
.works-grid::-webkit-scrollbar { display: none; }

.work-card {
  color: inherit;
  text-decoration: none;
  grid-template-rows: auto auto;
  /* flex-shrink:0 防止移动端露出下一张时卡片被压缩、标题挤成竖排碎字 */
  flex: 0 0 clamp(300px, 32vw, 460px);
  flex-shrink: 0;
  min-width: 0;
  display: grid;
  overflow: hidden;
  transition: transform 0.3s;
  position: relative;
  cursor: pointer;
  scroll-snap-align: start;
}
.work-card:hover {
  transform: translateY(-8px);
}
.work-card.featured {
  flex-basis: clamp(340px, 38vw, 540px);
}
.work-card.featured .cover {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent-soft), 0 18px 48px rgba(0, 0, 0, 0.45);
}
.work-card.featured .cover img {
  opacity: 1;
  filter: saturate(1) contrast(1);
}
.work-card.featured .copy {
  opacity: 1;
  border-bottom-color: var(--accent);
}

.cover {
  background: var(--bg-card);
  border: 1px solid var(--card-border);
  border-radius: 20px;
  aspect-ratio: 16 / 9;
  position: relative;
  overflow: hidden;
}
.cover:after {
  content: '';
  pointer-events: none;
  background: linear-gradient(#0000 54%, #02080d7a);
  position: absolute;
  inset: 0;
}
.cover img {
  object-fit: cover;
  opacity: 0.46;
  filter: saturate(0.62) contrast(0.96);
  width: 100%;
  height: 100%;
  transition:
    transform 0.52s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.32s,
    opacity 0.32s;
  display: block;
}
.cover span {
  z-index: 2;
  color: #ffffffd1;
  letter-spacing: 0.1em;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 11px;
  font-weight: 500;
  position: absolute;
  bottom: 13px;
  right: 16px;
}
.cover .featured-badge {
  position: absolute;
  top: 16px;
  left: 16px;
  bottom: auto;
  right: auto;
  z-index: 2;
  width: auto;
  padding: 7px 12px;
  border-radius: 999px;
  background: var(--accent);
  color: #000;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  white-space: nowrap;
}
.cover .enter-hint {
  bottom: auto;
  top: 16px;
  right: 16px;
  padding: 7px 12px;
  border-radius: 999px;
  background: var(--accent);
  color: #000;
  font-weight: 700;
  opacity: 0;
  transform: translateY(-6px);
  transition:
    opacity 0.28s,
    transform 0.28s;
}
.work-card:hover .cover .enter-hint {
  opacity: 1;
  transform: translateY(0);
}

.copy {
  opacity: 0.68;
  border-bottom: 1px solid var(--experience-line);
  padding: 18px 2px 20px;
  transition:
    opacity 0.28s,
    border-color 0.28s;
  position: relative;
  z-index: 2;
}
.copy > p {
  color: var(--accent-fg);
  letter-spacing: 0.14em;
  margin: 0 0 9px;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 9px;
  font-weight: 700;
}
.title-line {
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  display: flex;
  white-space: nowrap;
}
.copy h3 {
  color: var(--text-main);
  font-size: 20px;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.title-arrow {
  flex: 0 0 auto;
  color: var(--accent-fg);
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 18px;
  transition: transform 0.28s;
  transform: translate(0);
}
.copy small {
  color: var(--text-sub);
  letter-spacing: 0.04em;
  margin-top: 10px;
  font-size: 12px;
  display: block;
}

.work-card:hover .cover img,
.work-card.active .cover img {
  opacity: 1;
  filter: saturate(1) contrast(1);
}
.work-card:hover .copy,
.work-card.active .copy {
  opacity: 1;
  border-bottom-color: var(--accent);
}
.work-card:hover .title-arrow,
.work-card.active .title-arrow {
  transform: translateY(-4px);
}

/* 轮播进度点：随滚动位置高亮，键盘可聚焦 */
.carousel-dots {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}
.carousel-dots button {
  width: 8px;
  height: 8px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: var(--border-weak, rgba(255, 255, 255, 0.2));
  cursor: pointer;
  transition: width 0.25s, background 0.25s;
}
.carousel-dots button.active {
  width: 24px;
  background: var(--accent);
}

@media (max-width: 768px) {
  .work-card,
  .work-card.featured {
    /* 露出下一张约 14vw 的封面边缘作为滑动暗示，避免露出的文字挤成竖排碎字 */
    flex-basis: min(86vw, 380px);
  }
  .work-card .copy h3 {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .section-heading h2 {
    font-size: clamp(24px, 7vw, 32px);
  }
  .section-heading h2 span {
    margin-left: 4px;
  }
  .section-heading {
    gap: 8px;
  }
  .carousel-nav {
    padding-bottom: 2px;
    flex: 0 0 auto;
  }
  .carousel-nav button {
    width: 44px;
    height: 44px;
  }
}
</style>
