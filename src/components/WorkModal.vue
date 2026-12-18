<template>
  <article v-if="work" class="work-page">
    <header class="work-topbar">
      <a :href="backHref" class="work-back">← 返回{{ backLabel }}</a>
      <span class="work-top-title">{{ work.title }}</span>
      <a href="#/" class="work-home">返回首页</a>
    </header>

    <div class="work-wrap">
      <section class="work-intro">
        <p class="work-kicker">
          <span v-if="work.tags && work.tags.length">{{ work.tags[0] }}</span>
          CASE STUDY
        </p>
        <h1>{{ work.title }}</h1>
        <p class="work-subtitle">{{ work.desc }}</p>
      </section>

      <section class="work-meta">
        <div class="meta-cell">
          <span>客户</span>
          <strong>{{ work.org || '—' }}</strong>
        </div>
        <div class="meta-cell">
          <span>项目类别</span>
          <strong>{{ (work.tags || []).slice(0, 2).join(' / ') || '—' }}</strong>
        </div>
        <div class="meta-cell">
          <span>项目开始时间</span>
          <strong>{{ work.year || '—' }}</strong>
        </div>
        <div class="meta-cell">
          <span>项目结束时间</span>
          <strong>{{ work.endYear || work.year || '至今' }}</strong>
        </div>
      </section>

      <figure class="work-cover">
        <img
          :src="imgSrc(work.img)"
          :srcset="imgSrcSet(work.img)"
          sizes="(max-width: 768px) 94vw, 1180px"
          :data-original="work.img"
          :alt="`${work.title}项目封面`"
          decoding="async"
          @error="fallbackToOriginal"
        />
      </figure>

      <section v-if="hasStory" class="work-story">
        <section
          v-for="item in storySections"
          :key="item.key"
          class="story-item"
        >
          <h2>{{ item.label }}</h2>
          <ol v-if="item.key === 'decisions'" class="decision-list">
            <li v-for="(decision, index) in work.decisions" :key="index">
              <span class="decision-no">{{ index + 1 }}</span>
              <span>{{ decision }}</span>
            </li>
          </ol>
          <p v-else>{{ work[item.key] }}</p>
        </section>
      </section>

      <a
        v-if="work.link"
        class="work-link"
        :href="work.link"
        :target="work.link.startsWith('#/') ? '_self' : '_blank'"
        :rel="work.link.startsWith('#/') ? undefined : 'noopener noreferrer'"
      >
        <ExternalLink :size="15" />
        <span>访问项目</span>
        <ArrowUpRight :size="13" />
      </a>

      <section v-if="detailImages.length" class="work-gallery">
        <h2>项目详情图</h2>
        <div class="gallery-list">
          <img
            v-for="(pic, index) in detailImages"
            :key="index"
            :src="imgSrc(pic)"
            :srcset="imgSrcSet(pic)"
            sizes="(max-width: 768px) 94vw, 1180px"
            :data-original="pic"
            :alt="`${work.title}界面详情图 ${index + 1}`"
            loading="lazy"
            decoding="async"
            @error="fallbackToOriginal"
          />
        </div>
      </section>

      <section class="related-section">
        <div class="related-strip">
          <button class="related-nav" aria-label="向左滑动项目图片" @click="scrollRelated(-1)">
            <ArrowLeft :size="20" />
          </button>
          <div ref="relatedTrack" class="related-track">
            <a
              v-for="item in relatedWorks"
              :key="item.id"
              :href="`#/work/${item.id}`"
              class="related-thumb"
            >
              <img
                :src="imgSrc(item.img)"
                :srcset="imgSrcSet(item.img)"
                sizes="(max-width: 768px) 40vw, 280px"
                :data-original="item.img"
                :alt="`${item.title}项目封面`"
                loading="lazy"
                decoding="async"
                @error="fallbackToOriginal"
              />
              <span class="related-copy">
                <strong>{{ item.title }}</strong>
                <small>{{ item.year }} · {{ (item.tags || [])[0] || '案例' }}</small>
              </span>
              <ArrowUpRight :size="16" class="related-link-arrow" />
            </a>
          </div>
          <button class="related-nav" aria-label="向右滑动项目图片" @click="scrollRelated(1)">
            <ArrowRight :size="20" />
          </button>
        </div>
      </section>

      <footer class="work-footer">
        <span>UI DESIGN BY XWT</span>
        <span>{{ work.year }} · {{ work.title }}</span>
      </footer>
    </div>
    <button class="work-top" title="回到顶部" @click="backToTop">
      <ArrowUp :size="17" />
    </button>
  </article>

  <section v-else class="work-empty">
    <h1>没有找到这个项目</h1>
    <a href="#/">← 返回首页</a>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ExternalLink, ArrowUpRight, ArrowLeft, ArrowRight, ArrowUp } from '@lucide/vue'
import { visibleWorks, workCategories } from '../data/portfolio.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

const props = defineProps({
  workId: { type: [String, Number], default: '' },
})

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const work = computed(
  () => visibleWorks.find((item) => String(item.id) === String(props.workId)) || null,
)
const relatedTrack = ref(null)
const relatedWorks = computed(() =>
  visibleWorks.filter((item) => !work.value || item.id !== work.value.id),
)
const detailImages = computed(() =>
  (work.value?.gallery || []).filter((pic) => pic !== work.value?.img),
)
const scrollRelated = (direction) => {
  const el = relatedTrack.value
  if (!el) return
  const card = el.querySelector('.related-thumb')
  const step = card ? card.getBoundingClientRect().width + 14 : el.clientWidth * 0.6
  el.scrollBy({ left: direction * step, behavior: 'smooth' })
}
const backToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

const category = computed(() =>
  work.value ? workCategories.find((item) => item.works?.includes(work.value.id)) : null,
)
const backHref = computed(() => (category.value ? `#/works/${category.value.id}` : '#/'))
const backLabel = computed(() => (category.value ? `${category.value.title}` : '首页'))

const storySections = [
  { key: 'context', label: '业务背景' },
  { key: 'challenge', label: '关键难点' },
  { key: 'decisions', label: '关键决策' },
  { key: 'outcome', label: '结果与验证' },
  { key: 'roleDetail', label: '我的角色' },
]
const hasStory = computed(() => {
  if (!work.value || work.value.storyVisible === false) return false
  return storySections.some((item) => {
    const value = work.value[item.key]
    return Array.isArray(value) ? value.length > 0 : Boolean(value)
  })
})
</script>

<style scoped>
.work-page {
  min-height: 100vh;
  padding-top: 0;
  background: var(--bg-base);
  color: var(--text-main);
}
.work-topbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: var(--nav-height);
  padding: 0 var(--section-pad-x, clamp(20px, 5vw, 72px));
  border-bottom: 1px solid var(--border-weak);
  background: rgba(10, 10, 11, 0.72);
  backdrop-filter: blur(20px);
}
.work-back,
.work-home {
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
  text-decoration: none;
  transition: color 0.18s;
}
.work-back:hover,
.work-home:hover {
  color: var(--accent-fg);
}
.work-top-title {
  overflow: hidden;
  max-width: 50%;
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.work-wrap {
  width: 100%;
  max-width: var(--container-max, 1480px);
  margin: 0 auto;
  padding: 0 var(--section-pad-x, clamp(20px, 5vw, 72px)) 80px;
}
.work-intro {
  padding: clamp(40px, 6vw, 82px) 0 28px;
}
.work-kicker {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 18px;
  color: var(--accent-fg);
  font-family: var(--mono, monospace);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.2em;
}
.work-kicker span {
  padding: 4px 10px;
  border: 1px solid var(--accent-border);
  border-radius: 99px;
  background: var(--accent-soft);
}
.work-intro h1 {
  margin: 0 0 18px;
  font-size: clamp(34px, 5vw, 68px);
  font-weight: 300;
  line-height: 1.08;
  letter-spacing: -0.04em;
}
.work-subtitle {
  width: 100%;
  max-width: none;
  margin: 0;
  color: rgba(255, 255, 255, 0.52);
  font-size: 14px;
  line-height: 1.9;
}
.work-meta {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid var(--border-weak);
  border-radius: var(--radius, 16px);
  background: var(--surface-2);
}
.meta-cell {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px 24px;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
}
.meta-cell:last-child {
  border-right: 0;
}
.meta-cell span {
  color: rgba(255, 255, 255, 0.38);
  font-size: 11px;
}
.meta-cell strong {
  color: var(--text-main);
  font-size: 15px;
  font-weight: 600;
}
.work-cover {
  width: fit-content;
  max-width: 100%;
  margin: 32px auto 0;
  overflow: visible;
  background: transparent;
}
.work-cover img {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: none;
  object-fit: contain;
  border-radius: 12px;
}
.work-story {
  display: flex;
  flex-direction: column;
  gap: 30px;
  margin-top: 56px;
  padding-top: 36px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.story-item h2 {
  margin: 0 0 12px;
  color: var(--accent-fg);
  font-size: 16px;
  font-weight: 700;
}
.story-item p,
.decision-list li {
  margin: 0;
  color: var(--text-main);
  font-size: 14px;
  line-height: 1.9;
}
.decision-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.decision-list li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.decision-no {
  flex: 0 0 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent-fg);
  font-size: 11px;
  font-weight: 700;
}
.work-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 32px;
  padding: 11px 18px;
  border: 1px solid var(--accent-fg);
  border-radius: 99px;
  background: var(--accent-soft);
  color: var(--accent-fg);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}
.work-gallery {
  margin-top: 56px;
}
.work-gallery h2 {
  margin: 0 0 18px;
  color: var(--accent-fg);
  font-size: 16px;
  font-weight: 700;
}
.gallery-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.gallery-list img {
  display: block;
  width: 100%;
  border-radius: 10px;
  object-fit: contain;
}
.related-section {
  margin-top: 72px;
  padding-top: 34px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.related-strip {
  display: flex;
  align-items: center;
  gap: 16px;
}
.related-nav {
  flex: 0 0 44px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.04);
  color: var(--accent-fg);
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}
.related-nav:hover {
  border-color: var(--accent-fg);
  background: var(--accent-soft);
}
.related-track {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: flex-start;
  gap: 14px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}
.related-track::-webkit-scrollbar {
  display: none;
}
.related-thumb {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 0 0 clamp(260px, 36vw, 380px);
  min-width: 0;
  min-height: 96px;
  padding: 8px 14px 8px 8px;
  overflow: hidden;
  border: 1px solid var(--border-weak);
  border-radius: 12px;
  background: var(--bg-card);
  transition: transform 0.2s, border-color 0.2s, background 0.2s;
}
.related-thumb:hover {
  transform: translateY(-3px);
  border-color: var(--accent-border);
  background: var(--card-hover);
}
.related-thumb img {
  display: block;
  flex: 0 0 42%;
  width: 42%;
  height: 80px;
  border-radius: 8px;
  object-fit: cover;
}
.related-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.related-copy strong {
  overflow: hidden;
  color: var(--text-main);
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.related-copy small {
  color: var(--text-weak);
  font-family: var(--mono, monospace);
  font-size: 10px;
}
.related-link-arrow {
  flex: none;
  color: var(--accent-fg);
}
.work-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 64px;
  padding: 24px;
  border: 1px solid var(--border-weak);
  border-radius: 12px;
  background:
    linear-gradient(90deg, rgba(16, 16, 15, 0.84), rgba(16, 16, 15, 0.54) 60%, rgba(16, 16, 15, 0.7)),
    url('/images/bg-gold-contours.webp') center right / cover no-repeat, var(--bg-base);
  color: var(--text-weak);
  font-family: var(--mono, monospace);
  font-size: 10px;
  letter-spacing: 0.08em;
}
.work-top {
  position: fixed;
  right: 20px;
  bottom: 34px;
  z-index: 25;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--card-border);
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--text-main);
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background 0.2s;
}
.work-top:hover {
  border-color: var(--accent-fg);
  background: var(--accent-soft);
  color: var(--accent-fg);
}
.work-empty {
  display: grid;
  min-height: 100vh;
  place-content: center;
  gap: 18px;
  background: var(--bg-base);
  color: var(--text-main);
  text-align: center;
}
.work-empty a {
  color: var(--accent-fg);
  font-size: 13px;
}
@media (max-width: 900px) {
  .work-meta {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .meta-cell:nth-child(2) {
    border-right: 0;
  }
  .meta-cell:nth-child(-n + 2) {
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }
  .related-track {
    justify-content: flex-start;
    overflow-x: auto;
    padding-bottom: 6px;
  }
  .related-thumb {
    flex: 0 0 42%;
    width: auto;
  }
}
@media (max-width: 600px) {
  .work-wrap {
    padding: 0 18px 60px;
  }
  .work-top-title {
    display: none;
  }
  .meta-cell {
    padding: 16px;
  }
  .work-top {
    right: 12px;
    bottom: 18px;
  }
}
</style>
