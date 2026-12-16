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
  /* 前台配色规范（依据 XWT.docx 暗金方案）：暖黑底、象牙白标题、香槟金品牌色 */
  --accent: #c5a46b; /* 品牌填充：主按钮 / 精选标记 / 时间轴节点 */
  --accent-fg: #c5a46b; /* 强调文字与图标 */
  --accent-hover: #dcc18f;
  --accent-soft: rgba(197, 164, 107, 0.12);
  --accent-border: rgba(197, 164, 107, 0.38);

  --bg-base: #10100f; /* 页面底色：首屏与内容区 */
  --bg-raised: #151513; /* 分区背景：经历与页脚 */
  --bg-card: #191917; /* 项目与能力卡片 */
  --card-bg: #191917;
  --card-hover: #22221f;
  --bg-dark:
    radial-gradient(circle at 15% 10%, rgba(197, 164, 107, 0.075), transparent 48%), var(--bg-base);
  --bg-dark2: var(--bg-raised);
  --surface-2: rgba(242, 240, 235, 0.05);

  --mono: 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace;

  --text-main: #f2f0eb; /* 标题 */
  --text-body: #c2bfb8; /* 正文 */
  --text-sub: #c2bfb8;
  --text-weak: #99958d; /* 辅助信息 */

  --line: #35332e;
  --experience-line: #35332e;
  --border-weak: #35332e;
  --card-border: #35332e;

  --tag-bg: #191917;
  --tag-border: #35332e;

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
  font-family: -apple-system, 'PingFang SC', sans-serif;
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
  outline: 2px solid var(--accent);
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
</style>
