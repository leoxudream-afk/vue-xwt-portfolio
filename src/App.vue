<template>
  <main class="portfolio-page">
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

import { onMounted } from 'vue'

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

/* ========== 深色主题（默认） ========== */
:root {
  --accent: #c8ff00; /* 强调色：当背景/描边用 */
  --accent-fg: #c8ff00; /* 强调色：当文字用（深色下同 accent） */
  --accent-soft: rgba(201, 255, 26, 0.08);
  --accent-border: rgba(201, 255, 26, 0.35);

  --bg-dark:
    radial-gradient(circle at 8% 8%, #0848563b, #0000 34%),
    radial-gradient(circle at 94% 72%, #4108372e, #0000 38%), #030812;
  --bg-dark2:
    linear-gradient(90deg, #0000 0 58%, #ffffff05 58% 58.1%, #0000 58.1%) 0 0 / 100% 100%,
    linear-gradient(#ffffff04 1px, #0000 1px) 0 0 / 100% 72px, #030812;
  --bg-card: linear-gradient(145deg, #ffffff06, #0000 58%), #070e16e6;

  --text-main: #ffffff;
  --text-sub: #888;
  --text-weak: #ffffff66;

  --line: #adc7d72e;
  --experience-line: #adc7d72e;
  --border-weak: rgba(255, 255, 255, 0.06);
  --card-border: rgba(211, 230, 237, 0.18);

  --tag-bg: #ffffff06;
  --tag-border: #d7e9ef2e;

  --radius: 16px;
}

/* ========== 浅色主题 ========== */
html.light {
  --accent: #c8ff00;
  --accent-fg: #4a5c00; /* 浅色底上 accent 文字用深橄榄绿，保证对比度 */
  --accent-soft: rgba(120, 160, 0, 0.14);
  --accent-border: rgba(120, 160, 0, 0.4);

  --bg-dark:
    radial-gradient(circle at 8% 8%, #d9f4fb, #0000 34%),
    radial-gradient(circle at 94% 72%, #f7e6f2, #0000 38%), #f5f5f5;
  --bg-dark2: #e9e9e9;
  --bg-card: #ffffff;

  --text-main: #1a1a1a;
  --text-sub: #666;
  --text-weak: #00000066;

  --line: #0000001a;
  --experience-line: #0000001a;
  --border-weak: rgba(0, 0, 0, 0.08);
  --card-border: rgba(0, 0, 0, 0.12);

  --tag-bg: rgba(0, 0, 0, 0.04);
  --tag-border: rgba(0, 0, 0, 0.12);
}

body {
  font-family: -apple-system, 'PingFang SC', sans-serif;
  background: var(--bg-dark);
  color: var(--text-main);
  line-height: 1.6;
  padding-top: 80px;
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
</style>
