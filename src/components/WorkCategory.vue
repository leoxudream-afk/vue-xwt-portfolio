<template>
  <div class="category-page">
    <!-- 顶部：返回 + 栏目切换 + 主题切换 -->
    <header class="cat-topbar">
      <a
        href="#/"
        class="back-home"
      >
        <span class="back-arrow">←</span>
        <img
          :src="siteAssets.logo"
          alt=""
          class="top-logo"
        />
        <span class="back-text">返回首页</span>
      </a>

      <nav class="cat-tabs">
        <a
          v-for="cat in categories"
          :key="cat.id"
          :href="`#/works/${cat.id}`"
          class="cat-tab"
          :class="{ active: cat.id === category.id }"
        >
          <span class="tab-no">{{ cat.no }}</span>
          {{ cat.badge }}
        </a>
      </nav>

      <button
        class="top-theme"
        @click="toggleTheme"
        :aria-label="isLight ? '切换到深色' : '切换到浅色'"
      >
        {{ isLight ? '🌙' : '☀️' }}
      </button>
    </header>

    <!-- 栏目 Hero（作品集栏目不用，直接用内容区标题） -->
    <section
      v-if="!isCollection"
      class="cat-hero"
    >
      <div
        class="cat-hero-bg"
        :style="{ backgroundImage: `url(${category.cover})` }"
      ></div>
      <div class="cat-hero-shade"></div>

      <div class="cat-hero-inner">
        <p class="cat-eyebrow">
          <span>COLLECTION {{ category.no }}</span>
          <span class="eyebrow-line"></span>
          <span>{{ category.badge }}</span>
        </p>
        <h1 class="cat-title">{{ category.title }}</h1>
        <p class="cat-title-en">{{ category.titleEn }}</p>
        <p class="cat-slogan">{{ category.slogan }}</p>
        <p class="cat-intro">{{ category.intro }}</p>

        <div class="capabilities">
          <span
            v-for="cap in category.capabilities"
            :key="cap"
            class="capability"
            >{{ cap }}</span
          >
        </div>
      </div>

      <div class="cat-hero-stats">
        <template v-if="isSpecial">
          <div>
            <strong>{{ String(annualCount).padStart(2, '0') }}</strong>
            <span>年度作品</span>
          </div>
          <div>
            <strong>{{ String(videoCount).padStart(2, '0') }}</strong>
            <span>动态影像</span>
          </div>
        </template>
        <div>
          <strong>{{ isSpecial ? annualYears : isCollection ? '03' : years }}</strong>
          <span>{{ isCollection ? '媒介类型' : '年份跨度' }}</span>
        </div>
        <div v-if="!isSpecial">
          <strong>政企</strong>
          <span>服务领域</span>
        </div>
      </div>
    </section>

    <!-- 年度作品集（特别栏目） -->
    <template v-if="isSpecial">
      <section
        v-for="group in annualGroups"
        :key="group.year"
        class="year-block"
      >
        <div class="year-head">
          <div class="year-mark">
            <strong>{{ group.year }}</strong>
            <span>{{ group.label }}</span>
          </div>
          <div class="year-meta">
            <p>{{ group.note }}</p>
            <span>{{ String(group.items.length).padStart(2, '0') }} 件作品</span>
          </div>
        </div>

        <div class="annual-grid">
          <article
            v-for="(item, index) in group.items"
            :key="`${group.year}-${index}`"
            class="annual-item"
            :class="{ 'is-video': item.type === 'video' }"
            @click="openMedia(item)"
          >
            <div class="annual-cover">
              <img
                v-if="item.type === 'image'"
                :src="imgSrc(item.src)"
                :srcset="imgSrcSet(item.src)"
                sizes="(max-width: 768px) 86vw, 380px"
                :data-original="item.src"
                :alt="`${item.title}，年度作品封面`"
                loading="lazy"
                decoding="async"
                @error="fallbackToOriginal"
              />
              <video
                v-else
                :src="item.src"
                :poster="item.poster"
                muted
                loop
                playsinline
                preload="metadata"
              ></video>
              <span class="media-badge">{{
                item.type === 'video' ? '▶ 视频' : '图片'
              }}</span>
              <span class="media-open">查看 ↗</span>
            </div>
            <div class="annual-info">
              <h3>{{ item.title }}</h3>
              <p>{{ item.desc }}</p>
            </div>
          </article>
        </div>
      </section>
    </template>

    <!-- 作品集栏目：每套作品集由多张图片 / 视频 / PDF 组成 -->
    <section
      v-else-if="isCollection"
      class="collection-block"
    >
      <div class="works-head">
        <div>
          <p class="works-kicker">PORTFOLIO COLLECTIONS</p>
          <h2>作品集</h2>
        </div>
        <p class="works-hint">点击作品集查看完整图文、视频与方案</p>
      </div>

      <div class="collection-grid">
        <article
          v-for="(item, index) in collections"
          :key="item.id"
          class="collection-card"
          @click="openCollection(item)"
        >
          <div class="collection-cover">
            <img
              :src="imgSrc(item.cover)"
              :srcset="imgSrcSet(item.cover)"
              sizes="(max-width: 768px) 86vw, 380px"
              :data-original="item.cover"
              :alt="`${item.title}作品集封面`"
              loading="lazy"
              decoding="async"
              @error="fallbackToOriginal"
            />
            <span class="collection-index">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="collection-open">查看作品集 ↗</span>
            <span class="collection-count">{{ item.media?.length || 0 }} 项素材</span>
          </div>
          <div class="collection-info">
            <div class="work-tags">
              <span
                v-for="tag in item.tags"
                :key="tag"
                >{{ tag }}</span
              >
              <time v-if="item.year">{{ item.year }}</time>
            </div>
            <h3>{{ item.title }}</h3>
            <p class="collection-en">{{ item.titleEn }}</p>
            <p class="collection-sub">{{ item.subtitle || item.description }}</p>
            <div class="collection-types">
              <span v-if="item.media?.some((m) => m.type === 'image')">图片</span>
              <span v-if="item.media?.some((m) => m.type === 'video')">视频</span>
              <span v-if="item.media?.some((m) => m.type === 'pdf')">PDF</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 普通栏目的作品网格 -->
    <section
      v-else
      class="works-block"
    >
      <div class="works-head">
        <div>
          <p class="works-kicker">SELECTED WORKS</p>
          <h2>项目作品集</h2>
        </div>
        <p class="works-hint">点击任意项目查看完整介绍</p>
      </div>

      <div class="works-grid">
        <article
          v-for="(work, index) in works"
          :key="work.id"
          class="work-item"
          role="button"
          tabindex="0"
          :aria-label="`查看项目：${work.title}`"
          @click="openWork(work)"
          @keydown.enter.prevent="openWork(work)"
          @keydown.space.prevent="openWork(work)"
        >
          <div class="work-cover">
            <img
              :src="imgSrc(work.img)"
              :srcset="imgSrcSet(work.img)"
              sizes="(max-width: 768px) 86vw, 380px"
              :data-original="work.img"
              :alt="`${work.title}，${work.org || '项目'}封面`"
              loading="lazy"
              decoding="async"
              @error="fallbackToOriginal"
            />
            <span class="work-index">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="work-open">查看项目 ↗</span>
          </div>
          <div class="work-info">
            <div class="work-tags">
              <span
                v-for="tag in work.tags"
                :key="tag"
                >{{ tag }}</span
              >
              <time v-if="work.year">{{ work.year }}</time>
            </div>
            <h3>{{ work.title }}</h3>
            <p class="work-org">{{ work.org }}</p>
            <p class="work-desc">{{ work.desc }}</p>
            <div class="work-role">
              <span>{{ work.role }}</span>
              <span class="work-arrow">↗</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 底部导流 -->
    <footer class="cat-footer">
      <div class="footer-inner">
        <div>
          <p class="footer-kicker">NEXT COLLECTION</p>
          <h3>继续看看 {{ nextCategory.title }}</h3>
          <p>{{ nextCategory.slogan }}</p>
        </div>
        <a
          :href="`#/works/${nextCategory.id}`"
          class="next-btn"
          >下一个栏目 →</a
        >
      </div>
      <a
        href="#/"
        class="footer-back"
        >← 返回首页</a
      >
    </footer>

    <WorkModal
      :visible="modalVisible"
      :work="selectedWork"
      @close="modalVisible = false"
    />

    <CollectionModal
      :visible="collectionVisible"
      :collection="selectedCollection"
      @close="collectionVisible = false"
    />

    <!-- 年度作品集灯箱：图片放大 / 视频播放 -->
    <div
      v-if="mediaItem"
      class="media-lightbox"
      @click.self="closeMedia"
    >
      <button
        class="lightbox-close"
        @click="closeMedia"
        aria-label="关闭"
      >
        ✕
      </button>
      <div class="lightbox-stage">
        <img
          v-if="mediaItem.type === 'image'"
          :src="imgSrc(mediaItem.src)"
          :srcset="imgSrcSet(mediaItem.src)"
          sizes="92vw"
          :data-original="mediaItem.src"
          :alt="`${mediaItem.title}${mediaItem.desc ? '，' + mediaItem.desc : ''}`"
          decoding="async"
          @error="fallbackToOriginal"
        />
        <video
          v-else
          :src="mediaItem.src"
          :poster="mediaItem.poster"
          controls
          autoplay
          playsinline
        ></video>
      </div>
      <div class="lightbox-caption">
        <h3>{{ mediaItem.title }}</h3>
        <p>{{ mediaItem.desc }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { workCategories, galleryWorks, annualShowcase, siteAssets, portfolioCollections } from '../data/portfolio.js'
import WorkModal from './WorkModal.vue'
import CollectionModal from './CollectionModal.vue'
import { imgSrc, imgSrcSet } from '../utils/image.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const props = defineProps({
  categoryId: { type: String, required: true },
})

const categories = workCategories
const category = computed(
  () => categories.find((c) => c.id === props.categoryId) || categories[0],
)
const isSpecial = computed(() => category.value.id === 'special')
const isCollection = computed(() => category.value.id === 'portfolio')
const annualGroups = annualShowcase.filter((group) => group.items?.length > 0)
const collections = computed(() => portfolioCollections.filter((item) => item.visible !== false))
const works = computed(() => {
  const source = category.value.works || []
  return source
    .map((id) => galleryWorks.find((work) => work.id === id) || galleryWorks[id])
    .filter((work) => work && work.visible !== false)
})
const years = computed(() => {
  const list = works.value.map((w) => w.year).filter(Boolean)
  if (!list.length) return '—'
  const nums = list.map((y) => parseInt(y, 10)).filter((n) => !Number.isNaN(n))
  if (!nums.length) return '—'
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  return min === max ? String(min) : `${min}–${max}`
})
const annualCount = computed(() =>
  annualGroups.reduce((sum, g) => sum + g.items.length, 0),
)
const annualYears = computed(() => {
  const list = annualGroups.map((g) => g.year).filter(Boolean).sort()
  if (!list.length) return '—'
  const short = (year) => year.slice(-2)
  return list.length === 1 ? short(list[0]) : `${short(list[0])}–${short(list[list.length - 1])}`
})
const videoCount = computed(() =>
  annualGroups.reduce(
    (sum, g) => sum + g.items.filter((i) => i.type === 'video').length,
    0,
  ),
)
const nextCategory = computed(() => {
  const i = categories.findIndex((c) => c.id === category.value.id)
  return categories[(i + 1) % categories.length]
})

const isLight = ref(false)
const toggleTheme = () => {
  isLight.value = !isLight.value
  document.documentElement.classList.toggle('light', isLight.value)
  localStorage.setItem('theme', isLight.value ? 'light' : 'dark')
}
onMounted(() => {
  // 与 NavBar 一致：读取 App.vue 已初始化的主题 class，保证系统偏好首次访问也正确
  isLight.value = document.documentElement.classList.contains('light')
})

const modalVisible = ref(false)
const selectedWork = ref(null)
const openWork = (work) => {
  selectedWork.value = work
  modalVisible.value = true
}

const collectionVisible = ref(false)
const selectedCollection = ref(null)
const openCollection = (item) => {
  selectedCollection.value = item
  collectionVisible.value = true
}

const mediaItem = ref(null)
const openMedia = (item) => {
  mediaItem.value = item
}
const closeMedia = () => {
  mediaItem.value = null
}
const onKeydown = (e) => {
  if (e.key === 'Escape') {
    closeMedia()
    modalVisible.value = false
    collectionVisible.value = false
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
watch([isSpecial, isCollection], () => {
  mediaItem.value = null
  modalVisible.value = false
  collectionVisible.value = false
})
</script>

<style scoped>
.category-page {
  min-height: 100vh;
  background: var(--bg-dark);
  color: var(--text-main);
}

/* ========== 顶部导航 ========== */
.cat-topbar {
  --top-bg: rgba(10, 10, 10, 0.55);
  --top-text: #ffffffe6;
  --top-border: rgba(255, 255, 255, 0.08);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  height: var(--nav-height);
  padding-inline: max(var(--section-pad-x), calc((100vw - var(--container-max)) / 2));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  background: var(--top-bg);
  border-bottom: 1px solid var(--top-border);
  backdrop-filter: blur(20px);
}
html.light .cat-topbar {
  --top-bg: rgba(255, 255, 255, 0.7);
  --top-text: #111;
  --top-border: rgba(0, 0, 0, 0.08);
}
.back-home {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--top-text);
  text-decoration: none;
  font-size: 13px;
  white-space: nowrap;
}
.back-arrow {
  font-size: 18px;
  transition: transform 0.25s;
}
.back-home:hover .back-arrow {
  transform: translateX(-4px);
}
.top-logo {
  width: 26px;
  height: 26px;
  border-radius: 50%;
}
.back-text {
  color: var(--text-sub);
}
.cat-tabs {
  display: flex;
  gap: 8px;
}
.cat-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: 999px;
  border: 1px solid transparent;
  color: var(--top-text);
  text-decoration: none;
  font-size: 12px;
  white-space: nowrap;
  transition: all 0.25s;
}
.cat-tab:hover {
  color: var(--accent-fg);
}
.cat-tab.active {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-fg);
}
.tab-no {
  opacity: 0.6;
  font-size: 10px;
}
.top-theme {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 50%;
  border: 1px solid var(--top-border);
  background: transparent;
  color: var(--top-text);
  font-size: 17px;
  cursor: pointer;
}

/* ========== 栏目 Hero ========== */
.cat-hero {
  position: relative;
  min-height: 88vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
  padding: calc(var(--section-pad-y) + var(--space-2)) var(--section-pad-x) var(--section-pad-y);
}
.cat-hero-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: saturate(0.55) contrast(1.02) brightness(0.62);
  transform: scale(1.04);
}
html.light .cat-hero-bg {
  filter: saturate(0.5) contrast(1.02) brightness(1.18);
}
.cat-hero-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(3, 8, 18, 0.96) 0%,
    rgba(3, 8, 18, 0.86) 42%,
    rgba(3, 8, 18, 0.58) 100%
  );
}
html.light .cat-hero-shade {
  background: linear-gradient(
    90deg,
    rgba(245, 245, 245, 0.97) 0%,
    rgba(245, 245, 245, 0.88) 45%,
    rgba(245, 245, 245, 0.6) 100%
  );
}
.cat-hero-inner {
  position: relative;
  z-index: 2;
  max-width: 720px;
}
.cat-eyebrow {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--accent-fg);
  letter-spacing: 0.18em;
  font-size: 11px;
  font-weight: 700;
}
.eyebrow-line {
  width: 36px;
  height: 1px;
  background: var(--accent);
}
.cat-title {
  margin: 22px 0 0;
  font-size: clamp(42px, 6vw, 92px);
  font-weight: 800;
  line-height: 1.02;
  letter-spacing: -0.04em;
  color: #fff;
  text-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
}
html.light .cat-title {
  color: #111;
  text-shadow: none;
}
.cat-title-en {
  margin: 10px 0 0;
  color: rgba(255, 255, 255, 0.55);
  letter-spacing: 0.24em;
  font-size: clamp(10px, 1.1vw, 14px);
  font-weight: 600;
}
html.light .cat-title-en {
  color: rgba(0, 0, 0, 0.45);
}
.cat-slogan {
  margin: 32px 0 0;
  color: var(--accent-fg);
  font-size: clamp(18px, 2vw, 26px);
  font-weight: 600;
  letter-spacing: 0.02em;
}
.cat-intro {
  margin: 14px 0 0;
  max-width: 600px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 14px;
  line-height: 1.9;
}
html.light .cat-intro {
  color: rgba(0, 0, 0, 0.66);
}
.capabilities {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 28px;
}
.capability {
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-fg);
  font-size: 11px;
}
.cat-hero-stats {
  position: absolute;
  z-index: 2;
  right: clamp(20px, 6vw, 100px);
  bottom: 60px;
  display: flex;
  gap: clamp(24px, 4vw, 56px);
  padding: 20px 28px;
  border-radius: 18px;
  background: rgba(3, 8, 18, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(16px);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35);
}
html.light .cat-hero-stats {
  background: rgba(245, 245, 245, 0.82);
  border-color: rgba(0, 0, 0, 0.1);
}
.cat-hero-stats > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 88px;
}
.cat-hero-stats > div + div {
  padding-left: clamp(24px, 4vw, 56px);
  border-left: 1px solid var(--border-weak);
}
.cat-hero-stats strong {
  color: var(--accent-fg);
  font-size: clamp(24px, 3vw, 40px);
  font-weight: 700;
  line-height: 1;
}
.cat-hero-stats span {
  color: var(--text-sub);
  font-size: 11px;
  letter-spacing: 0.08em;
}

/* ========== 作品网格 ========== */
.works-block {
  padding: var(--section-pad-y) var(--section-pad-x);
  background: var(--bg-dark2);
}
.works-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  max-width: var(--container-max);
  margin: 0 auto var(--section-head-gap);
}
.works-kicker {
  color: var(--accent-fg);
  letter-spacing: 0.2em;
  font-size: 11px;
  font-weight: 700;
}
.works-head h2 {
  margin: 10px 0 0;
  color: var(--text-main);
  font-size: clamp(30px, 3.5vw, 52px);
  font-weight: 300;
  letter-spacing: -0.04em;
}
.works-hint {
  color: var(--text-sub);
  font-size: 12px;
}
.works-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--grid-gap-lg);
  max-width: var(--container-max);
  margin: 0 auto;
}
.work-item {
  background: var(--bg-card);
  border: 1px solid var(--card-border);
  border-radius: 20px;
  overflow: hidden;
  cursor: pointer;
  transition:
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.35s,
    box-shadow 0.35s;
}
.work-item:hover {
  transform: translateY(-8px);
  border-color: var(--accent-border);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25);
}
.work-cover {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #030812;
}
.work-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 22%;
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.work-item:hover .work-cover img {
  transform: scale(1.05);
}
.work-index {
  position: absolute;
  top: 18px;
  left: 20px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 11px;
  backdrop-filter: blur(8px);
}
.work-open {
  position: absolute;
  right: 18px;
  bottom: 18px;
  padding: 9px 16px;
  border-radius: 999px;
  background: var(--accent);
  color: #000;
  font-size: 12px;
  font-weight: 700;
  opacity: 0;
  transform: translateY(8px);
  transition: all 0.3s;
}
.work-item:hover .work-open {
  opacity: 1;
  transform: translateY(0);
}
.work-info {
  padding: var(--space-3);
}
.work-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.work-tags span,
.work-tags time {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--tag-bg);
  border: 1px solid var(--tag-border);
  color: var(--accent-fg);
  font-size: 10px;
}
.work-tags time {
  margin-left: auto;
  color: var(--text-sub);
}
.work-info h3 {
  margin: 16px 0 0;
  color: var(--text-main);
  font-size: clamp(18px, 1.6vw, 24px);
  font-weight: 600;
  line-height: 1.4;
}
.work-org {
  margin: 6px 0 0;
  color: var(--accent-fg);
  font-size: 12px;
}
.work-desc {
  margin: 14px 0 0;
  color: var(--text-sub);
  font-size: 13px;
  line-height: 1.8;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.work-role {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--border-weak);
  color: var(--text-weak);
  font-size: 11px;
}
.work-arrow {
  color: var(--accent-fg);
  font-size: 16px;
  transition: transform 0.3s;
}
.work-item:hover .work-arrow {
  transform: translate(3px, -3px);
}

/* ========== 年度作品集（特别栏目） ========== */
.year-block {
  padding: var(--section-pad-y) var(--section-pad-x) 0;
  background: var(--bg-dark2);
}
.year-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  max-width: var(--container-max);
  margin: 0 auto var(--section-head-gap);
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border-weak);
}
.year-mark {
  display: flex;
  align-items: baseline;
  gap: 18px;
}
.year-mark strong {
  font-size: clamp(52px, 8vw, 112px);
  font-weight: 300;
  line-height: 0.9;
  letter-spacing: -0.06em;
  color: var(--accent-fg);
}
.year-mark span {
  color: var(--text-weak);
  font-size: 11px;
  letter-spacing: 0.24em;
}
.year-meta {
  text-align: right;
}
.year-meta p {
  color: var(--text-main);
  font-size: 14px;
}
.year-meta span {
  display: block;
  margin-top: 6px;
  color: var(--text-sub);
  font-size: 11px;
  letter-spacing: 0.08em;
}
.annual-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--grid-gap-lg);
  max-width: var(--container-max);
  margin: 0 auto;
}
.annual-item {
  background: var(--bg-card);
  border: 1px solid var(--card-border);
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  transition:
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.35s,
    box-shadow 0.35s;
}
.annual-item:hover {
  transform: translateY(-6px);
  border-color: var(--accent-border);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.22);
}
.annual-cover {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #030812;
}
.annual-cover img,
.annual-cover video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 22%;
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.annual-item:hover .annual-cover img,
.annual-item:hover .annual-cover video {
  transform: scale(1.05);
}
.media-badge {
  position: absolute;
  top: 14px;
  left: 14px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(8px);
  color: #fff;
  font-size: 10px;
  letter-spacing: 0.06em;
}
.annual-item.is-video .media-badge {
  background: var(--accent);
  border-color: var(--accent);
  color: #000;
  font-weight: 700;
}
.media-open {
  position: absolute;
  right: 14px;
  bottom: 14px;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--accent);
  color: #000;
  font-size: 11px;
  font-weight: 700;
  opacity: 0;
  transform: translateY(6px);
  transition: all 0.3s;
}
.annual-item:hover .media-open {
  opacity: 1;
  transform: translateY(0);
}
.annual-info {
  padding: 18px 20px 22px;
}
.annual-info h3 {
  color: var(--text-main);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}
.annual-info p {
  margin: 8px 0 0;
  color: var(--text-sub);
  font-size: 12px;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.year-block:last-of-type {
  padding-bottom: 0;
}

/* ========== 媒体灯箱 ========== */
.media-lightbox {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 22px;
  padding: clamp(20px, 5vw, 70px);
  background: rgba(2, 6, 14, 0.94);
  backdrop-filter: blur(14px);
  animation: fade-in 0.25s ease;
}
@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.lightbox-close {
  position: absolute;
  top: 26px;
  right: 30px;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-size: 15px;
  cursor: pointer;
  transition: background 0.25s;
}
.lightbox-close:hover {
  background: var(--accent);
  color: #000;
}
.lightbox-stage {
  width: min(1100px, 100%);
  max-height: 74vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
.lightbox-stage img,
.lightbox-stage video {
  max-width: 100%;
  max-height: 74vh;
  object-fit: contain;
  border-radius: 10px;
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.5);
}
.lightbox-caption {
  text-align: center;
  color: #fff;
}
.lightbox-caption h3 {
  font-size: 18px;
  font-weight: 600;
}
.lightbox-caption p {
  margin-top: 6px;
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
}

/* ========== 底部导流 ========== */
.cat-footer {
  padding: var(--section-pad-y) var(--section-pad-x) var(--space-5);
  background: var(--bg-dark);
  border-top: 1px solid var(--border-weak);
}
.footer-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 30px;
  max-width: var(--container-max);
  margin: 0 auto;
}
.footer-kicker {
  color: var(--accent-fg);
  letter-spacing: 0.18em;
  font-size: 11px;
  font-weight: 700;
}
.footer-inner h3 {
  margin: 12px 0 0;
  color: var(--text-main);
  font-size: clamp(24px, 3vw, 42px);
  font-weight: 300;
}
.footer-inner p:last-child {
  margin: 8px 0 0;
  color: var(--text-sub);
  font-size: 13px;
}
.next-btn {
  flex: 0 0 auto;
  padding: 14px 28px;
  border-radius: 999px;
  background: var(--accent);
  color: #000;
  text-decoration: none;
  font-size: 14px;
  font-weight: 700;
  transition: transform 0.3s;
}
.next-btn:hover {
  transform: translateY(-3px);
}
.footer-back {
  display: inline-block;
  margin: 60px auto 0;
  color: var(--text-sub);
  text-decoration: none;
  font-size: 12px;
}

.collection-block {
  padding: var(--section-pad-y) var(--section-pad-x);
  background: var(--bg-dark2);
}
.collection-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--grid-gap-lg);
  max-width: var(--container-max);
  margin: 0 auto;
}
.collection-card {
  overflow: hidden;
  border: 1px solid var(--card-border);
  border-radius: 18px;
  background: var(--bg-card);
  cursor: pointer;
  transition: transform 0.3s, border-color 0.3s;
}
.collection-card:hover {
  transform: translateY(-6px);
  border-color: var(--accent-border);
}
.collection-cover {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
}
.collection-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}
.collection-card:hover .collection-cover img {
  transform: scale(1.04);
}
.collection-index {
  position: absolute;
  top: 14px;
  left: 16px;
  color: var(--accent-fg);
  font-family: var(--mono, monospace);
  font-size: 12px;
}
.collection-open {
  position: absolute;
  right: 14px;
  bottom: 14px;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--accent);
  color: #081000;
  font-size: 11px;
  font-weight: 600;
}
.collection-count {
  position: absolute;
  bottom: 14px;
  left: 16px;
  padding: 6px 10px;
  border-radius: 99px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 10px;
  backdrop-filter: blur(6px);
}
.collection-info {
  padding: 22px 24px 26px;
}
.collection-info h3 {
  margin: 14px 0 4px;
  color: var(--text-main);
  font-size: clamp(20px, 2vw, 26px);
  font-weight: 600;
  letter-spacing: -0.02em;
}
.collection-en {
  margin: 0;
  color: var(--accent-fg);
  font-family: var(--mono, monospace);
  font-size: 10px;
  letter-spacing: 0.14em;
}
.collection-sub {
  margin: 12px 0 18px;
  color: var(--text-sub);
  font-size: 13px;
  line-height: 1.6;
}
.collection-types {
  display: flex;
  gap: 8px;
}
.collection-types span {
  padding: 4px 10px;
  border: 1px solid var(--card-border);
  border-radius: 99px;
  color: var(--text-sub);
  font-size: 10px;
}

@media (max-width: 900px) {
  .cat-tabs {
    max-width: 100%;
    overflow-x: auto;
    padding-bottom: 4px;
    justify-content: flex-start;
  }
  .works-grid,
  .annual-grid,
  .collection-grid {
    grid-template-columns: 1fr;
  }
  .year-head {
    align-items: flex-start;
  }
  .year-meta {
    text-align: left;
  }
  .cat-hero-stats {
    position: relative;
    right: auto;
    bottom: auto;
    margin-top: 48px;
    flex-wrap: wrap;
    gap: 20px;
    padding: 20px;
  }
  .cat-hero-stats > div {
    min-width: 72px;
  }
  .cat-hero-stats > div + div {
    padding-left: 20px;
  }
  .footer-inner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
