<template>
  <section
    class="strengths-section"
    id="strengths"
  >
    <div class="section-inner">
      <header class="section-heading">
        <p>个人优势</p>
        <h2>Personal strengths <span>↘</span></h2>
      </header>

      <div class="strengths-grid">
        <article
          v-for="item in strengths"
          :key="item.id"
          class="strength-card"
          :class="{ wide: item.wide }"
        >
          <div class="meta">
            <span>{{ item.id }}</span>
            <small>{{ item.tag }}</small>
          </div>

          <h3>{{ item.title }}<span>✩</span></h3>

          <div class="details">
            <div class="tag-wrap">
              <span
                v-for="(detail, index) in item.details"
                :key="index"
                class="tag-item"
                :class="`tag-${index}`"
                :style="{ transitionDelay: `${index * 0.12}s` }"
              >
                {{ detail }}
              </span>
            </div>
          </div>

          <img
            :src="imgSrc(item.img)"
            :srcset="imgSrcSet(item.img)"
            sizes="(max-width: 768px) 120px, 160px"
            :data-original="item.img"
            :alt="`${item.title}能力图标`"
            loading="lazy"
            decoding="async"
            @error="fallbackToOriginal"
          />
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { strengths } from '../data/portfolio.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}
</script>

<style scoped>
.strengths-section {
  isolation: isolate;
  background:
    linear-gradient(180deg, rgba(16, 16, 15, 0.86), rgba(16, 16, 15, 0.94)),
    url('/images/bg-gold-particles.webp') center / cover no-repeat, var(--bg-base);
  min-height: 100svh;
  padding: var(--section-pad-y) var(--section-pad-x);
  position: relative;
  overflow: hidden;
}
html.light .strengths-section {
  background:
    radial-gradient(circle at 8% 8%, #d9f4fb, transparent 34%),
    radial-gradient(circle at 94% 72%, #f7e6f2, transparent 38%), #f5f5f5;
}

.section-inner {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: var(--container-max);
  min-height: 100svh;
  margin: 0 auto;
}

.section-heading {
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-start;
  margin-bottom: var(--section-head-gap);
}
.section-heading p {
  color: var(--text-sub);
  letter-spacing: 0.12em;
  margin: 8px 0 0;
  font-size: 14px;
}
.section-heading h2 {
  color: var(--text-main);
  letter-spacing: -0.045em;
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

.strengths-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(250px, 1fr));
  gap: var(--grid-gap);
  min-height: 0;
}

.strength-card {
  color: var(--text-main);
  background: var(--bg-card);
  border: 1px solid var(--card-border);
  border-radius: 22px;
  grid-column: span 2;
  min-width: 0;
  min-height: 0;
  padding: var(--space-3);
  position: relative;
  overflow: hidden;
  transition:
    background-color 0.32s,
    border-color 0.32s,
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.strength-card.wide {
  grid-column: span 3;
}

/* hover 整块荧光绿深字：深浅模式一致 */
.strength-card:hover {
  transform: translateY(-8px);
  background: var(--accent);
  border-color: var(--accent);
  color: #10100f;
}
.strength-card:hover .meta span {
  background: rgba(3, 8, 18, 0.14);
  border-color: rgba(3, 8, 18, 0.24);
  color: #10100f;
}
.strength-card:hover .meta small {
  color: rgba(3, 8, 18, 0.47);
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  z-index: 3;
}
.meta span {
  min-width: 36px;
  color: var(--accent-fg);
  text-align: center;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  padding: 5px 9px;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 10px;
  font-weight: 700;
  transition: all 0.26s;
}
.meta small {
  color: var(--text-sub);
  letter-spacing: 0.14em;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 8px;
  font-weight: 700;
  transition: color 0.26s;
}

.strength-card h3 {
  position: relative;
  z-index: 3;
  letter-spacing: 0.015em;
  max-width: 100%;
  margin: clamp(24px, 3vh, 38px) 0 0;
  font-size: clamp(19px, 1.65vw, 28px);
  font-weight: 400;
  line-height: 1.35;
  transition: color 0.26s;
}
.strength-card h3 span {
  color: var(--accent-fg);
  margin-left: 5px;
  transition: color 0.26s;
}
.strength-card:hover h3 span {
  color: #10100f;
}

.details {
  position: relative;
  z-index: 3;
  width: 100%;
  margin-top: clamp(24px, 3vh, 36px);
}
.tag-wrap {
  position: relative;
  min-height: 140px;
}
.tag-item {
  position: absolute;
  white-space: nowrap;
  padding: 12px 22px;
  border-radius: 999px;
  font-size: clamp(12px, 1vw, 16px);
  font-weight: 600;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
  opacity: 0;
  filter: blur(4px);
  transform: translateY(16px) scale(0.94);
  transition:
    opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
/* 三色标签是固定视觉语言，深浅通用 */
.tag-0 {
  background: #fff;
  color: #151513;
  top: 0;
  left: 0;
  z-index: 1;
}
.tag-1 {
  background: #151513;
  color: #fff;
  top: 36px;
  left: 80px;
  z-index: 2;
}
.tag-2 {
  background: var(--accent);
  color: var(--bg-base);
  top: 72px;
  left: 20px;
  z-index: 1;
}

.strength-card:hover .tag-item {
  opacity: 1;
  filter: blur(0);
  transform: translateY(0) scale(1);
}

.strength-card img {
  position: absolute;
  z-index: 1;
  bottom: 12px;
  right: 12px;
  width: min(28%, 168px);
  height: auto;
  object-fit: contain;
  opacity: 0.6;
  filter: saturate(0.8);
  pointer-events: none;
  transition:
    opacity 0.28s,
    transform 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.28s;
}
.strength-card:hover img {
  opacity: 0.2;
  filter: saturate(1);
}

@media (max-width: 1024px) {
  .strengths-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .strength-card,
  .strength-card.wide {
    grid-column: span 1;
  }
  .tag-wrap {
    min-height: 120px;
  }
}

@media (max-width: 768px) {
  .strengths-grid {
    grid-template-columns: 1fr;
  }
  .section-heading h2 {
    font-size: 32px;
  }
  .tag-wrap {
    min-height: 110px;
  }
  .tag-item {
    padding: 10px 16px;
  }
}
</style>
