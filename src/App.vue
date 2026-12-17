<template>
  <WorkModal
    v-if="detailType === 'work'"
    :key="`work-${detailId}`"
    :work-id="detailId"
  />
  <CollectionModal
    v-else-if="detailType === 'collection'"
    :key="`collection-${detailId}`"
    :collection-id="detailId"
  />
  <WorkCategory
    v-else-if="categoryId"
    :key="categoryId"
    :category-id="categoryId"
  />
  <main
    v-else
    class="portfolio-page"
  >
    <NavBar />
    <HeroSection />
    <ExperienceSection />
    <PersonalWorks />
    <StrengthsSection />
    <ContactSection />
  </main>
</template>

<script setup>
import NavBar from './components/NavBar.vue'
import HeroSection from './components/HeroSection.vue'
import ExperienceSection from './components/ExperienceSection.vue'
import PersonalWorks from './components/PersonalWorks.vue'
import StrengthsSection from './components/StrengthsSection.vue'
import ContactSection from './components/ContactSection.vue'
import WorkCategory from './components/WorkCategory.vue'
import WorkModal from './components/WorkModal.vue'
import CollectionModal from './components/CollectionModal.vue'
import { galleryWorks, portfolioCollections, workCategories } from './data/portfolio.js'
import { trackVisit } from './utils/track-visits'

import { ref, onMounted } from 'vue'

// 前台暂时固定深色：清除历史浅色选择，避免 localStorage 残留把页面切成浅色
localStorage.removeItem('theme')
document.documentElement.classList.remove('light')

// hash 路由：作品 / 作品集详情为二级页，栏目页保留 #/works/:id，其余为首页
const BASE_TITLE = 'XWT · 政企数字化 UI/UX 作品集'
const categoryId = ref('')
const detailType = ref('')
const detailId = ref('')
const validCategoryIds = new Set(workCategories.filter((item) => item.visible !== false).map((item) => item.id))
const syncRoute = () => {
  const workMatch = window.location.hash.match(/^#\/work\/(\d+)$/)
  const collectionMatch = window.location.hash.match(/^#\/collection\/([a-z0-9-]+)$/)
  const categoryMatch = window.location.hash.match(/^#\/works\/([a-z0-9-]+)$/)
  const nextType = workMatch ? 'work' : collectionMatch ? 'collection' : ''
  const nextDetailId = workMatch?.[1] || collectionMatch?.[1] || ''
  const id = categoryMatch?.[1]
  const nextCategory = id && validCategoryIds.has(id) ? id : ''
  if (
    nextType !== detailType.value ||
    nextDetailId !== detailId.value ||
    nextCategory !== categoryId.value
  ) {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
  detailType.value = nextType
  detailId.value = nextDetailId
  categoryId.value = nextCategory

  if (nextType === 'work') {
    const work = galleryWorks.find((item) => String(item.id) === nextDetailId)
    document.title = work ? `${work.title} · 项目详情 · XWT` : BASE_TITLE
  } else if (nextType === 'collection') {
    const collection = portfolioCollections.find((item) => item.id === nextDetailId)
    document.title = collection ? `${collection.title} · 作品集详情 · XWT` : BASE_TITLE
  } else {
    const category = nextCategory
      ? workCategories.find((item) => item.id === nextCategory)
      : null
    document.title = category ? `${category.title} · XWT 作品集` : BASE_TITLE
  }
}
syncRoute()
trackVisit()
window.addEventListener('hashchange', () => {
  syncRoute()
  trackVisit()
})

// 前台图片/图标：禁止右键另存、拖拽保存、长按保存与选中复制
const ASSET_SELECTOR = 'img, svg, [data-asset-protected]'
function isAssetTarget(event) {
  const target = event.target
  return target instanceof Element && Boolean(target.closest(ASSET_SELECTOR))
}
function blockAssetAction(event) {
  if (isAssetTarget(event)) event.preventDefault()
}
document.addEventListener('contextmenu', blockAssetAction, true)
document.addEventListener('dragstart', blockAssetAction, true)
document.addEventListener('selectstart', blockAssetAction, true)
document.addEventListener('copy', blockAssetAction, true)
document.addEventListener('auxclick', blockAssetAction, true)
document.addEventListener('click', (event) => {
  if (!isAssetTarget(event)) return
  if (event.target instanceof Element && event.target.closest('a, button')) return
  if (event.ctrlKey || event.metaKey || event.shiftKey) event.preventDefault()
}, true)

onMounted(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
        }
      })
    },
    { threshold: 0.15 },
  )

  document
    .querySelectorAll('.experience-section, .works-section, .strengths-section, .contact-section')
    .forEach((el) => {
      el.classList.add('scroll-reveal')
      observer.observe(el)
    })
})
</script>

<style>
@font-face {
  font-family: XInter;
  src: url('/fonts/Inter.ttf') format('truetype');
  font-weight: 100 900;
  font-display: swap;
}
@font-face {
  font-family: XHan;
  src: url('/fonts/Han.otf') format('opentype');
  font-weight: 250 900;
  font-display: swap;
}
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* ========== 前台图片/图标：禁止拖拽、选中与长按保存 ========== */
img,
svg,
[data-asset-protected] {
  -webkit-user-drag: none;
  user-select: none;
  -webkit-touch-callout: none;
}

/* ========== 隐藏页面滚动条：保留滚动能力，不占用布局宽度 ========== */
html,
body {
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* 旧版 Edge / IE */
}
html::-webkit-scrollbar,
body::-webkit-scrollbar {
  display: none; /* Chrome / Safari / Edge */
  width: 0;
  height: 0;
}

/* ========== 深色主题（默认） ========== */
:root {
  /* 前台配色规范（XWT V7 包内 xwt.css 暗钛金）：与后台共用同一组色值 */
  --accent: #c8b38d;
  --accent-fg: #c8b38d;
  --accent-hover: #e2d2b5;
  --accent-soft: #c8b38d14;
  --accent-border: #c8b38d50;

  --bg-base: #0a0a0b;
  --bg-raised: #101012;
  --bg-card: #161618;
  --card-bg: #161618;
  --card-hover: #1d1d20;
  --bg-dark: var(--bg-base);
  --bg-dark2: var(--bg-raised);
  --surface-2: #1d1d20;

  --mono: 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace;

  --text-main: #f5f5f7;
  --text-body: #c3c3c9;
  --text-sub: #c3c3c9;
  --text-weak: #a2a2ab;

  --line: #ffffff21;
  --experience-line: #c8b38d45;
  --border-weak: #ffffff21;
  --card-border: #323236;

  --tag-bg: #161618;
  --tag-border: #323236;

  --radius: 16px;

  /* ========== 间距系统（8px 基准） ========== */
  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-5: 40px;
  --space-6: 48px;
  --space-8: 64px;
  --space-10: 80px;
  --space-12: 96px;
  --space-15: 120px;

  /* 语义间距：全站统一 */
  --section-pad-x: clamp(20px, 5vw, 72px); /* 区块左右留白 */
  --section-pad-y: clamp(88px, 11vh, 132px); /* 区块上下留白 */
  --section-head-gap: clamp(32px, 4.5vh, 52px); /* 标题与内容间距 */
  --container-max: 1480px; /* 统一内容最大宽度 */
  --grid-gap: 20px; /* 统一卡片间距 */
  --grid-gap-lg: clamp(20px, 2.4vw, 36px); /* 大卡片网格间距 */
  --nav-height: 76px; /* 统一导航高度，body padding 与导航保持一致 */
}

/* ========== 浅色主题 ========== */
html.light {
  --accent: #c5a46b; /* 明暗主题共用香槟金填充 */
  --accent-fg: #74531f; /* 浅色底上的强调文字单独加深 */
  --accent-hover: #593b10;
  --accent-soft: rgba(197, 164, 107, 0.12);
  --accent-border: rgba(197, 164, 107, 0.38);

  --bg-base: #f7f5f0;
  --bg-raised: #f0ede6;
  --bg-card: #ffffff;
  --card-bg: #ffffff;
  --card-hover: #efeae0;
  --bg-dark:
    radial-gradient(circle at 15% 10%, rgba(197, 164, 107, 0.075), transparent 48%), var(--bg-base);
  --bg-dark2: var(--bg-raised);
  --surface-2: rgba(16, 16, 15, 0.04);

  --text-main: #24221e;
  --text-body: #514d45;
  --text-sub: #514d45;
  --text-weak: #716c63;

  --line: #ded9cf;
  --experience-line: #ded9cf;
  --border-weak: #ded9cf;
  --card-border: #ded9cf;

  --tag-bg: #ffffff;
  --tag-border: #ded9cf;
}

body {
  font-family: XInter, XHan, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: var(--bg-base);
  color: var(--text-main);
  line-height: 1.6;
  padding-top: var(--nav-height);
  transition:
    background 0.3s,
    color 0.3s;
}

a {
  color: inherit;
  text-decoration: none;
}
img {
  display: block;
  max-width: 100%;
}

/* 键盘可达：仅键盘聚焦时显示焦点环，不抹掉浏览器默认可访问性 */
:focus-visible {
  outline: 2px solid var(--accent-hover);
  outline-offset: 3px;
  border-radius: 4px;
}

.scroll-reveal {
  opacity: 0;
  transform: translateY(40px);
  transition:
    opacity 0.8s,
    transform 0.8s;
}
.scroll-reveal.is-visible {
  opacity: 1;
  transform: translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .scroll-reveal {
    opacity: 1;
    transform: none;
  }
}

/* ========== XWT V7 设计包细节 ========== */
#app .section-heading h2 {
  font-family: XInter, XHan, 'PingFang SC', sans-serif;
  font-size: clamp(34px, 3.6vw, 62px);
  font-weight: 500;
  letter-spacing: -0.045em;
}
#app .section-heading p {
  color: #e2cda7;
  letter-spacing: 0.13em;
  font-size: 14px;
}
#home .hero-copy h1 {
  font-weight: 700;
  letter-spacing: -0.048em;
}
#home .hero-copy h1 span:first-child {
  color: #e2cda7;
  letter-spacing: 0.01em;
}
#home .hero-copy h1 span + span {
  font-size: 0.91em;
  line-height: 1.13;
}
#home .hero-copy p {
  color: #f2f2f3;
  font-weight: 500;
  letter-spacing: 0.04em;
}
#home .hero-shade {
  background:
    linear-gradient(90deg, rgba(6, 9, 17, 0.72) 0%, rgba(8, 11, 19, 0.24) 55%, transparent 78%),
    linear-gradient(transparent 45%, rgba(8, 10, 17, 0.62));
}
#app .work-page .work-intro h1 {
  font-size: clamp(27px, 3.4vw, 56px);
  line-height: 1.35;
  text-wrap: balance;
}
#app .work-page .story-item h2 {
  color: #dec499;
  letter-spacing: 0.035em;
}
#app .work-page .story-item p,
#app .work-page .decision-list li {
  font-size: clamp(15px, 1.1vw, 17px);
  line-height: 1.82;
  letter-spacing: 0.015em;
  text-wrap: pretty;
}
#app .work-page .source-note {
  color: #c3bfba;
  font-size: 14px;
  line-height: 1.65;
}
#app .decision-no,
#app .meta-cell,
#app .reel .meter {
  font-variant-numeric: tabular-nums;
}
#app .strength-card {
  background: radial-gradient(ellipse at 98% 104%, #c8b38d0e, transparent 60%), var(--bg-card);
  border-color: #303034;
}
#app .strength-card:hover {
  transform: none;
  border-color: #c8b38da0;
  background: var(--card-hover);
}
#app .strength-card .tag-item::before {
  content: '–  ';
  color: var(--accent-fg);
}
@media (max-width: 768px) {
  #app .section-heading h2 {
    font-size: 32px;
  }
}

/* V7 首屏轮播：横向大卡片、叠加文字与进度条 */
#home .work-gallery {
  --card-width: clamp(265px, min(28vw, 39vh), 440px);
  bottom: max(64px, 128px - 6vh);
}
#home .work-card {
  aspect-ratio: auto;
}
#home .card-media {
  aspect-ratio: 16 / 9;
  background: linear-gradient(90deg, #17191e 0%, #17191e 48%, #0d0e11 100%);
}
#home .card-media::before {
  content: attr(data-no) ' — ' attr(data-en);
  top: 8%;
  left: 8%;
  color: #c8b38d;
  font: 600 10px XInter, Arial, sans-serif;
  letter-spacing: 0.12em;
}
#home .card-media::after {
  content: attr(data-title);
  top: 38%;
  left: 8%;
  right: auto;
  bottom: auto;
  color: #faf9f5;
  font-size: clamp(15px, 1.23vw, 20px);
  font-weight: 600;
  background: none;
  border: 0;
  box-shadow: none;
}
#home .card-media img {
  position: absolute;
  right: 0;
  top: 0;
  width: 58%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  mask-image: linear-gradient(90deg, transparent, #000 28%);
}
#home .card-caption {
  position: absolute;
  left: 8%;
  top: 55%;
  z-index: 2;
  display: block;
  padding: 0;
  background: none;
  border: 0;
  gap: 0;
}
#home .card-caption span {
  display: block;
  color: #d7d8dc;
  font-size: clamp(11px, 0.9vw, 13px);
  font-weight: 400;
  white-space: normal;
}
#home .card-caption small {
  display: none;
}
#home .card-caption span::after {
  content: '↗';
  display: inline-grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin-left: 10px;
  border: 1px solid #c8b38d88;
  border-radius: 50%;
  color: #e2cda7;
  font-size: 13px;
  vertical-align: middle;
}
#home .work-card.center {
  box-shadow: 0 0 0 1.5px #e0c594, 0 10px 36px #0008;
}
#home .work-card.center:hover {
  box-shadow: 0 0 0 2px #ffe2ab, 0 18px 32px #0009;
}
#home .gallery-arrow {
  position: absolute;
  top: calc(50% + 120px);
  z-index: 12;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid #ffffff4d;
  border-radius: 50%;
  background: #0a0a0bcc;
  color: #fff;
  font-size: 22px;
  cursor: pointer;
}
#home .gallery-arrow.prev { left: 24px; }
#home .gallery-arrow.next { right: 24px; }
#home .gallery-meter {
  position: absolute;
  bottom: 34px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 12;
  display: flex;
  align-items: center;
  gap: 13px;
  color: #d7d8dc;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
#home .gallery-meter i {
  display: block;
  width: clamp(80px, 10vw, 150px);
  height: 2px;
  background: #ffffff35;
}
#home .gallery-meter b {
  display: block;
  height: 100%;
  background: #e2c795;
  transition: width 0.34s;
}
@media (max-width: 768px) {
  #home .work-gallery {
    --card-width: clamp(213px, 69vw, 318px);
    bottom: 72px;
  }
  #home .gallery-arrow { top: calc(50% + 90px); }
  #home .gallery-meter { bottom: 24px; }
}

/* V7 背景：正文纯暗钛金，联系区使用包内 wave */
#home .hero-section {
  background: var(--bg-base);
}
#app .works-section {
  background: var(--bg-base);
}
#app .experience-section,
#app .strengths-section {
  background: var(--bg-raised);
}
#app .contact-section {
  background:
    linear-gradient(#0a0a0b55, #0a0a0b55),
    url('/images/v7-wave.webp') center / cover no-repeat, var(--bg-base);
}
</style>

<style src="./v7.css"></style>

<style>
/* V7 包代码接入后的局部修正：保留卡片的文字层与人物主视觉 */
#home .tile .card-media,
#home .tile .card-media img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  mask-image: none;
}
#home .tile .card-media::before,
#home .tile .card-media::after,
#home .tile .card-caption {
  content: none;
  display: none;
}
/* 详情页封面：完整展示，比例跟随原图 */
#app .work-cover {
  width: 100%;
  max-width: 100%;
  margin: 32px 0 0;
}
#app .work-cover img {
  width: 100%;
  max-width: 100%;
  height: auto;
  max-height: none;
  object-fit: contain;
  object-position: center;
}
</style>
