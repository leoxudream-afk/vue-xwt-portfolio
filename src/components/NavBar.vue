<template>
  <header
    class="nav-bar"
    :class="{ 'is-scrolled': scrolled }"
  >
    <a
      href="#home"
      class="brand"
    >
      <img
        :src="siteAssets.logo"
        alt="品牌logo"
        class="brand-mark"
      />
      <img
        v-if="siteAssets.brandNameImage"
        :src="imgSrc(siteAssets.brandNameImage)"
        :srcset="imgSrcSet(siteAssets.brandNameImage)"
        :data-original="siteAssets.brandNameImage"
        alt="品牌名称"
        class="brand-name-image"
        @error="fallbackToOriginal"
      />
      <span v-else>{{ siteAssets.brandName || 'XWT' }}</span>
    </a>

    <nav class="nav-links">
      <a
        href="#experience"
        :class="{ 'nav-active': activeId === 'experience' }"
        @click.prevent="scrollToSection('experience')"
        >工作经历</a
      >
      <a
        href="#works"
        :class="{ 'nav-active': activeId === 'works' }"
        @click.prevent="scrollToSection('works')"
        >精选作品</a
      >
      <a
        href="#strengths"
        :class="{ 'nav-active': activeId === 'strengths' }"
        @click.prevent="scrollToSection('strengths')"
        >设计能力</a
      >
    </nav>

    <div class="right-component">
      <a
        href="#contact"
        class="contact-btn"
        @click.prevent="scrollToSection('contact')"
        >联系方式</a
      >
      <button
        class="menu-toggle"
        :aria-label="menuOpen ? '关闭菜单' : '打开菜单'"
        :aria-expanded="menuOpen"
        @click="menuOpen = !menuOpen"
      >
        <span></span><span></span><span></span>
      </button>
    </div>

    <nav v-if="menuOpen" class="mobile-nav">
      <a href="#experience" @click.prevent="goMobile('experience')">工作经历</a>
      <a href="#works" @click.prevent="goMobile('works')">精选作品</a>
      <a href="#strengths" @click.prevent="goMobile('strengths')">设计能力</a>
      <a href="#contact" @click.prevent="goMobile('contact')">联系方式</a>
    </nav>
  </header>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { siteAssets } from '../data/portfolio.js'
import { smoothScroll } from '../utils/motion.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const activeId = ref('experience')
const scrolled = ref(false)
const menuOpen = ref(false)

const goMobile = (id) => {
  menuOpen.value = false
  scrollToSection(id)
}

const debounce = (fn, delay = 80) => {
  let timer = null
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

const handleScroll = () => {
  scrolled.value = window.scrollY > 40
  const navList = [{ id: 'experience' }, { id: 'works' }, { id: 'strengths' }, { id: 'contact' }]
  for (const item of navList) {
    const el = document.getElementById(item.id)
    if (!el) continue
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight / 2 && rect.bottom > window.innerHeight / 2) {
      activeId.value = item.id
      break
    }
  }
}
const scrollFn = debounce(handleScroll)

const scrollToSection = (id) => {
  const el = document.getElementById(id)
  if (!el) return
  activeId.value = id
  const navHeight = document.querySelector('.nav-bar')?.clientHeight ?? 76
  const top = el.getBoundingClientRect().top + window.scrollY - navHeight
  smoothScroll(window, { top, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', scrollFn)
  handleScroll()
})

onUnmounted(() => {
  window.removeEventListener('scroll', scrollFn)
})
</script>

<style scoped>
.nav-bar {
  --nav-bg: #0a0a0bef;
  --nav-text: #dadbe0;
  --nav-item-default-bg: #ffffff0b;
  --nav-item-border: #c8b38d99;
  --nav-border-weak: rgba(53, 51, 46, 0.7);

  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px max(var(--section-pad-x), calc((100vw - var(--container-max)) / 2));
  background: var(--nav-bg);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--nav-border-weak);
  box-shadow:
    0 20px 56px #030a0e52,
    inset 0 1px #ffffff38,
    inset 0 -1px #ffffff0f;
  transition: box-shadow 0.25s, background 0.25s;
}
/* 滚动超过 40px 时补一层细阴影，避免下层文字与导航内容互相干扰 */
.nav-bar.is-scrolled {
  box-shadow:
    0 6px 24px #030a0e99,
    0 1px 0 var(--nav-border-weak),
    inset 0 1px #ffffff1f;
}

.brand {
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 143px;
  height: 42px;
  padding: 0 20px 0 11px;
  overflow: hidden;
  color: var(--nav-text);
  text-decoration: none;
}
.brand-mark {
  background: none;
  border-radius: 0;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  object-fit: contain;
}
.brand-name-image {
  display: block;
  width: auto;
  height: 24px;
  max-width: 140px;
  object-fit: contain;
}
.brand span {
  letter-spacing: -0.035em;
  font-family: XInter, Arial, sans-serif;
  font-size: 20px;
  font-weight: 750;
}

.nav-links {
  color: var(--nav-text);
  letter-spacing: 0.04em;
  white-space: nowrap;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(34px, 3.5vw, 58px);
  font-size: 13px;
  font-weight: 500;
}

.nav-links a {
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0 18px;
  background: var(--nav-item-default-bg);
  border: 1px solid transparent;
  transition: all 0.22s ease;
  color: var(--nav-text);
  text-decoration: none;
}

.nav-links a.nav-active {
  background: none;
  border: none;
  color: #e2d2b5;
  text-decoration: underline;
  text-underline-offset: 9px;
  text-decoration-thickness: 2px;
}
.nav-bar.at-intro .nav-links a.nav-active {
  color: var(--nav-text);
  text-decoration: none;
}

.nav-links a:hover {
  color: var(--accent-fg);
}
html:not(.light) .nav-links a:hover {
  color: var(--accent);
}

.contact-btn {
  padding: 10px 24px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  font-size: 14px;
  transition: all 0.3s ease;
  color: var(--nav-text);
  text-decoration: none;
}
.contact-btn:hover {
  background: var(--accent);
  color: #000;
  border-color: var(--accent);
}

.theme-toggle {
  width: 44px;
  height: 44px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.3s ease;
  color: var(--nav-text);
}
.theme-toggle:hover {
  background: var(--accent);
  border-color: var(--accent);
}

.right-component {
  display: flex;
  gap: 16px;
  align-items: center;
}

.menu-toggle {
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  cursor: pointer;
}
.menu-toggle span {
  display: block;
  width: 16px;
  height: 2px;
  background: var(--nav-text);
  border-radius: 2px;
}
.mobile-nav {
  position: absolute;
  top: 100%;
  right: 16px;
  display: flex;
  flex-direction: column;
  min-width: 160px;
  padding: 8px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 14px;
  background: rgba(10, 10, 10, 0.95);
  backdrop-filter: blur(16px);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
}
.mobile-nav a {
  padding: 12px 14px;
  border-radius: 9px;
  color: #ffffffe6;
  font-size: 14px;
}
.mobile-nav a:hover {
  background: var(--accent-soft);
  color: var(--accent);
}
.light .mobile-nav {
  background: rgba(255, 255, 255, 0.96);
  border-color: rgba(0, 0, 0, 0.1);
}
.light .mobile-nav a { color: #24221e; }

/* ========== 浅色模式 ========== */
.light .nav-bar {
  --nav-bg: rgba(247, 245, 240, 0.82);
  --nav-text: #24221e;
  --nav-item-default-bg: rgba(16, 16, 15, 0.05);
  --nav-item-border: rgba(116, 83, 31, 0.3);
  --nav-border-weak: rgba(222, 217, 207, 0.8);
  box-shadow:
    0 20px 56px #00000014,
    inset 0 1px #ffffffcc,
    inset 0 -1px #00000008;
}
.light .nav-bar.is-scrolled {
  box-shadow:
    0 6px 24px #0000001f,
    0 1px 0 var(--nav-border-weak),
    inset 0 1px #ffffffb3;
}
.light .theme-toggle {
  background: rgba(0, 0, 0, 0.06);
  border-color: rgba(0, 0, 0, 0.2);
}
.light .contact-btn {
  border-color: rgba(0, 0, 0, 0.2);
}

@media (max-width: 768px) {
  .nav-bar {
    padding: 16px 20px;
  }
  .nav-links,
  .contact-btn {
    display: none;
  }
  .menu-toggle {
    display: flex;
  }
  .right-component {
    gap: 10px;
  }
}
</style>
