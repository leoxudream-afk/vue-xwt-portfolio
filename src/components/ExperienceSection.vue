<template>
  <section
    class="experience-section"
    id="experience"
  >
    <div class="section-inner">
      <header class="section-heading">
        <h2>WORK EXPERIENCE <span>↘</span></h2>
        <p>个人经历</p>
      </header>

      <div class="profile">
        <figure class="portrait">
          <img
            :src="imgSrc(siteAssets.avatar)"
            :srcset="imgSrcSet(siteAssets.avatar)"
            sizes="(max-width: 768px) 120px, 160px"
            :data-original="siteAssets.avatar"
            alt="XWT 个人头像，8 年政企数字化设计师"
            loading="lazy"
            decoding="async"
            @error="fallbackToOriginal"
          />
        </figure>
        <div class="about">
          <p class="eyebrow">ABOUT ME</p>
          <h3>Hi, I am XWT</h3>
          <p class="intro">
            8 年政企 UI/UX设计师、 产品设计师、工程师，擅长项目方案、界面设计与标书交付。
          </p>

          <div class="highlights">
            <article>
              <span>当前身份</span>
              <strong>UI/UX Designer</strong>
            </article>
            <article>
              <span>服务方向</span>
              <strong>政企数字化 / UI 产品 / 标书交付 / 前端开发</strong>
            </article>
          </div>

          <div class="stats">
            <article
              v-for="s in stats"
              :key="s.label"
            >
              <strong
                >{{ s.num }} <span>{{ s.unit }}</span></strong
              >
              <p>{{ s.label }}</p>
            </article>
          </div>

          <div class="tags">
            <p>个性标签</p>
            <div>
              <span
                v-for="tag in tags"
                :key="tag"
                >{{ tag }}></span
              >
            </div>
          </div>
        </div>
      </div>

      <div class="career">
        <div class="career-title">
          <p>CAREER PATH</p>
          <h3>工作经历</h3>
        </div>

        <div class="timeline">
          <article
            v-for="(item, i) in careers"
            :key="i"
            class="career-item"
          >
            <time>
              <span
                class="career-marker"
                aria-hidden="true"
              ></span>
              {{ item.time }}
            </time>
            <h4>{{ item.company }}</h4>
            <strong>{{ item.role }}</strong>
            <p>{{ item.desc }}</p>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { careerList, stats, tags, siteAssets } from '../data/portfolio.js'
import { imgSrc, imgSrcSet } from '../utils/image.js'

function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}
const careers = careerList
</script>

<style scoped>
.experience-section {
  background:
    linear-gradient(180deg, rgba(16, 16, 15, 0.88), rgba(16, 16, 15, 0.96)),
    url('/images/bg-matte-gold.webp') center / cover no-repeat, var(--bg-base);
  padding: var(--section-pad-y) var(--section-pad-x);
}
html.light .experience-section {
  background:
    radial-gradient(ellipse at 12% 18%, rgba(217, 244, 251, 0.7), transparent 46%),
    #eef1f4;
}
.section-inner {
  max-width: var(--container-max);
  margin: 0 auto;
}

.section-heading {
  flex-direction: column-reverse;
  align-items: flex-start;
  margin-bottom: var(--section-head-gap);
  display: flex;
}
.section-heading p {
  color: var(--text-sub);
  letter-spacing: 0.12em;
  margin: 7px 0 0;
  font-size: 14px;
}
.section-heading h2 {
  color: var(--text-main);
  letter-spacing: -0.035em;
  margin: 0;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: clamp(34px, 3.5vw, 58px);
  font-weight: 300;
  line-height: 1;
}
.section-heading h2 span {
  color: var(--accent-fg);
  margin-left: 8px;
  font-size: 0.48em;
  display: inline-block;
  transform: translateY(-0.1em);
}

.profile {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 60px;
}
.portrait img {
  border-radius: var(--radius);
  object-fit: cover;
  object-position: center 29%;
  width: 100%;
  height: 100%;
}
.eyebrow {
  color: var(--accent-fg);
  letter-spacing: 0.14em;
  margin: 0 0 8px;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 9px;
  font-weight: 800;
}
.about h3 {
  color: var(--text-main);
  letter-spacing: -0.04em;
  margin: 0;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: clamp(38px, 4.2vw, 64px);
  font-weight: 300;
  line-height: 1;
}
.intro {
  color: var(--text-sub);
  max-width: 780px;
  margin: 18px 0 0;
  font-size: 14px;
  line-height: 1.85;
}

.highlights {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 32px;
}
.highlights article {
  border-bottom: 1px solid var(--experience-line);
  min-width: 0;
  padding: 16px 0 14px 0;
}
.highlights span {
  color: var(--accent-fg);
  letter-spacing: 0.1em;
  margin-bottom: 8px;
  font-size: 10px;
  display: block;
}
.highlights strong {
  color: var(--text-main);
  font-variant-numeric: tabular-nums;
  font-family:
    DIN Pro,
    Microsoft YaHei,
    sans-serif;
  font-size: 14px;
  font-weight: 500;
  display: block;
  overflow-wrap: anywhere;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  border-bottom: 1px solid var(--experience-line);
  margin-top: 0;
}
.stats article {
  min-width: 0;
  padding: 24px 18px 24px 0;
  position: relative;
}
.stats strong {
  color: var(--text-main);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.055em;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: clamp(28px, 2.5vw, 42px);
  font-weight: 500;
  line-height: 0.95;
  display: block;
}
.stats strong span {
  color: var(--accent-fg);
  letter-spacing: 0;
  margin-left: 3px;
  font-size: 0.48em;
}
.stats p {
  color: var(--text-sub);
  letter-spacing: 0.12em;
  margin: 10px 0 0;
  font-size: 10px;
}

.tags {
  grid-template-columns: 1fr;
  align-items: start;
  gap: 10px;
  margin-top: 24px;
  display: grid;
}
.tags > p {
  color: var(--accent-fg);
  letter-spacing: 0.08em;
  margin: 0;
  font-size: 10px;
}
.tags > div {
  flex-wrap: wrap;
  gap: 8px;
  display: flex;
}
.tags span {
  color: var(--text-sub);
  background: var(--tag-bg);
  border: 1px solid var(--tag-border);
  border-radius: 999px;
  padding: 7px 11px;
  font-size: 10px;
}

.career {
  margin-top: clamp(42px, 6vh, 72px);
}
.career-title {
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 20px;
  display: flex;
}
.career-title p {
  font-size: 12px;
  color: var(--accent-fg);
  letter-spacing: 2px;
}
.career-title h3 {
  color: var(--text-main);
  letter-spacing: 0.06em;
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.timeline {
  border-top: 1px solid var(--experience-line);
  grid-template-columns: repeat(3, minmax(0, 1fr));
  display: grid;
}
.career-item {
  min-width: 0;
  padding: 24px clamp(18px, 2vw, 32px) 0 0;
  position: relative;
}
.career-marker {
  background: var(--accent);
  width: 9px;
  height: 9px;
  position: absolute;
  top: -29px;
  left: 0;
  transform: rotate(45deg);
  box-shadow: 0 0 18px var(--accent-border);
}
.career-item time {
  position: relative;
  display: block;
  color: var(--accent-fg);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 10px;
}
.career-item h4 {
  color: var(--text-main);
  margin: 12px 0 8px;
  font-size: clamp(16px, 1.25vw, 20px);
  font-weight: 600;
}
.career-item strong {
  color: var(--accent-fg);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  padding: 5px 9px;
  font-size: 10px;
  font-weight: 700;
  display: inline-flex;
}
.career-item p {
  color: var(--text-sub);
  max-width: 360px;
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.7;
}

@media (max-width: 768px) {
  .profile {
    grid-template-columns: 1fr;
  }
  .highlights {
    grid-template-columns: 1fr;
  }
  .section-heading h2 {
    font-size: 32px;
  }
  .timeline {
    position: relative;
    grid-template-columns: 1fr;
    gap: 0;
    border-top: 0;
    padding-left: 22px;
  }
  .timeline::before {
    content: '';
    position: absolute;
    top: 4px;
    bottom: 8px;
    left: 4px;
    width: 1px;
    background: var(--experience-line);
  }
  .career-item {
    padding: 24px 0 26px;
  }
  .career-item:last-child {
    padding-bottom: 0;
  }
  .career-marker {
    top: 50%;
    left: -22px;
    transform: translateY(-50%) rotate(45deg);
  }
  .career-item p {
    max-width: 100%;
  }
}
</style>
