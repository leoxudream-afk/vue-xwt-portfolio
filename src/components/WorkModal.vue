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

      <section v-if="work.gallery && work.gallery.length" class="work-gallery">
        <h2>项目详情图</h2>
        <div class="gallery-list">
          <img
            v-for="(pic, index) in work.gallery"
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

      <footer class="work-footer">
        <span>UI DESIGN BY XWT</span>
        <span>{{ work.year }} · {{ work.title }}</span>
      </footer>
    </div>
  </article>

  <section v-else class="work-empty">
    <h1>没有找到这个项目</h1>
    <a href="#/">← 返回首页</a>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { ExternalLink, ArrowUpRight } from '@lucide/vue'
import { galleryWorks, workCategories } from '../data/portfolio.js'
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

const visibleWorks = galleryWorks.filter((item) => item.visible !== false)
const work = computed(
  () => visibleWorks.find((item) => String(item.id) === String(props.workId)) || null,
)
const currentIndex = computed(() =>
  work.value ? visibleWorks.findIndex((item) => item.id === work.value.id) : -1,
)

const relatedWorks = computed(() => {
  if (!visibleWorks.length) return []
  const start = currentIndex.value < 0 ? 0 : currentIndex.value
  return [1, 2]
    .map((step) => visibleWorks[(start + step) % visibleWorks.length])
    .filter(Boolean)
})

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
const hasStory = computed(() =>
  storySections.some((item) => {
    if (!work.value) return false
    const value = work.value[item.key]
    return Array.isArray(value) ? value.length > 0 : Boolean(value)
  }),
)
</script>

<style scoped>
.work-page {
  min-height: 100vh;
  background: var(--bg-dark);
  color: var(--text-main);
}
.work-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 60px;
  padding: 0 var(--section-pad-x, clamp(20px, 5vw, 72px));
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(6, 8, 11, 0.82);
  backdrop-filter: blur(14px);
}
.work-back,
.work-home {
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
  text-decoration: none;
  transition: color 0.18s;
}
.work-back:hover,
.work-home:hover {
  color: #c8ff00;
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
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 24px 80px;
}
.work-intro {
  padding: clamp(40px, 6vw, 82px) 0 28px;
}
.work-kicker {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 18px;
  color: #c8ff00;
  font-family: var(--mono, monospace);
  font-size: 11px;
  letter-spacing: 0.14em;
}
.work-kicker span {
  padding: 4px 10px;
  border: 1px solid rgba(200, 255, 0, 0.34);
  border-radius: 99px;
  background: rgba(200, 255, 0, 0.1);
}
.work-intro h1 {
  margin: 0 0 18px;
  font-size: clamp(34px, 5vw, 68px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.02em;
}
.work-subtitle {
  max-width: 720px;
  margin: 0;
  color: rgba(255, 255, 255, 0.52);
  font-size: 14px;
  line-height: 1.9;
}
.work-meta {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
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
  margin: 32px 0 0;
  overflow: hidden;
  border-radius: 16px;
  background: #111;
}
.work-cover img {
  display: block;
  width: 100%;
  max-height: 70vh;
  object-fit: cover;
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
  color: #c8ff00;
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
  background: rgba(200, 255, 0, 0.12);
  color: #c8ff00;
  font-size: 11px;
  font-weight: 700;
}
.work-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 32px;
  padding: 11px 18px;
  border: 1px solid #c8ff00;
  border-radius: 99px;
  background: rgba(200, 255, 0, 0.1);
  color: #c8ff00;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}
.work-gallery {
  margin-top: 56px;
}
.work-gallery h2 {
  margin: 0 0 18px;
  font-size: 18px;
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
  color: var(--text-main);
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
.work-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 64px;
  padding-top: 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.32);
  font-family: var(--mono, monospace);
  font-size: 10px;
  letter-spacing: 0.08em;
}
.work-empty {
  display: grid;
  min-height: 100vh;
  place-content: center;
  gap: 18px;
  background: var(--bg-dark);
  color: var(--text-main);
  text-align: center;
}
.work-empty a {
  color: #c8ff00;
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
  .related-grid {
    grid-template-columns: 1fr;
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
}
</style>
