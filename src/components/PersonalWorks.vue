<template>
  <section
    class="works-section"
    id="works"
  >
    <div class="section-inner">
      <header class="section-heading">
        <p>个人作品</p>
        <h2>Personal Works <span>↘</span></h2>
      </header>

      <div class="works-grid">
        <div
          v-for="work in works"
          :key="work.id"
          class="work-card"
          :class="{ active: activeId === work.id }"
          @click="handleCardClick(work)"
        >
          <div class="cover">
            <img
              :src="work.img"
              :alt="work.title"
            />
            <span>{{ work.id }}</span>
          </div>

          <div class="copy">
            <p>{{ work.tag }}</p>
            <div>
              <h3>{{ work.title }}</h3>
              <span>↗</span>
            </div>
            <small>{{ work.desc }}</small>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { personalWorks } from '../data/portfolio.js'
const works = personalWorks
const activeId = ref(personalWorks[0].id)

const handleCardClick = (work) => {
  activeId.value = work.id
  if (work.link) {
    window.open(work.link, '_blank', 'noreferrer')
  }
}
</script>

<style scoped>
.works-section {
  padding: 120px 40px;
  background: var(--bg-dark2);
}

.section-inner {
  flex-direction: column;
  width: min(1480px, 100% - 112px);
  min-height: 100svh;
  margin: 0 auto;
  padding: clamp(92px, 10vh, 132px) 0 clamp(70px, 8vh, 104px);
  display: flex;
}

.section-heading {
  flex-direction: column-reverse;
  align-items: flex-start;
  margin-bottom: clamp(34px, 5vh, 56px);
  display: flex;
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

.works-grid {
  flex: 1;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(18px, 2vw, 32px);
  min-height: 0;
  display: grid;
}

.work-card {
  outline: none;
  grid-template-rows: minmax(0, 1fr) auto;
  min-width: 0;
  display: grid;
  overflow: hidden;
  transition: transform 0.3s;
  position: relative;
  cursor: pointer;
}
.work-card:hover {
  transform: translateY(-8px);
}

.cover {
  background: var(--bg-card);
  border: 1px solid var(--card-border);
  border-radius: 20px;
  min-height: clamp(300px, 43vh, 560px);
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
.copy > div {
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  display: flex;
}
.copy h3 {
  color: var(--text-main);
  font-size: 20px;
  margin: 0;
}
.copy span {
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
.work-card:hover .copy span,
.work-card.active .copy span {
  transform: translateY(-4px);
}

@media (max-width: 768px) {
  .works-grid {
    grid-template-columns: 1fr;
  }
  .section-heading h2 {
    font-size: 32px;
  }
}
</style>
