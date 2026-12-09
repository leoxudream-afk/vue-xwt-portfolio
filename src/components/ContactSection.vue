<template>
  <section
    class="contact-section"
    id="contact"
  >
    <div class="contact-section-glow"></div>

    <div class="section-inner">
      <div class="intro">
        <p class="kicker">联系方式</p>

        <h2 class="title-animate">
          <span class="line">
            <span
              class="char char-micro"
              v-for="(c, idx) in line1"
              :key="idx"
              :data-index="idx"
              >{{ c }}</span
            >
          </span>

          <p class="line">
            <span
              class="char char-micro"
              :data-index="0"
              >A</span
            >

            <span class="accent good-animate">
              <span
                class="char good-char"
                v-for="(c, idx) in lineGood"
                :key="idx"
                :style="{ '--delay': idx * 0.22 + 's' }"
                >{{ c }}</span
              >
            </span>
          </p>

          <span class="line">
            <span
              class="char char-micro"
              v-for="(c, idx) in lineStart"
              :key="idx"
              :data-index="idx + 1"
              >{{ c }}</span
            >

            <span
              class="arrow-right char-micro"
              :data-index="8"
              >↘</span
            >
          </span>
        </h2>

        <a
          href="#home"
          class="brand"
        >
          <img
            :src="siteAssets.logo"
            alt=""
          />
          <span>XWT</span>
        </a>
      </div>

      <aside class="panel">
        <div class="topline">
          <span>CONTACT</span>
          <small>05</small>
        </div>

        <dl class="list">
          <div>
            <dt>手机号</dt>
            <dd>
              <a :href="`tel:${contact.phone}`">{{ contact.phone }}</a>
            </dd>
          </div>
          <div>
            <dt>微信号</dt>
            <dd>{{ contact.wechat }}</dd>
          </div>
          <div>
            <dt>邮箱</dt>
            <dd>
              <a :href="`mailto:${contact.email}`">{{ contact.email }}</a>
            </dd>
          </div>
        </dl>

        <div class="qr-block">
          <p>UI DESIGN BY XWT</p>
          <div class="qr-frame">
            <img
              :src="siteAssets.contactQr"
              alt="微信二维码"
            />
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<script setup>
import { contactInfo, siteAssets } from '../data/portfolio.js'
const contact = contactInfo

const line1 = "LET'S CREATE".split('')
const lineGood = 'GOOD'.split('')
const lineStart = 'START'.split('')
</script>

<style scoped>
.contact-section {
  isolation: isolate;
  background:
    radial-gradient(circle at 18% 78%, #0544504d, #0000 34%),
    radial-gradient(circle at 83% 20%, #748f1a33, #0000 28%),
    radial-gradient(circle at 82% 86%, #5e711021, #0000 25%),
    linear-gradient(118deg, #020709 0%, #07070b 54%, #080508 100%);
  min-height: auto;
  padding: var(--section-pad-y) var(--section-pad-x);
  position: relative;
  overflow: hidden;
}
html.light .contact-section {
  background:
    radial-gradient(circle at 18% 78%, #cfe9ee, transparent 34%),
    radial-gradient(circle at 83% 20%, #eef5c8, transparent 28%),
    radial-gradient(circle at 82% 86%, #e8edc9, transparent 25%),
    linear-gradient(118deg, #f7f7f7 0%, #efefef 54%, #f5f5f5 100%);
}

.contact-section-glow {
  z-index: -1;
  aspect-ratio: 1;
  filter: blur(100px);
  pointer-events: none;
  background: #acdc2617;
  border-radius: 50%;
  width: min(34vw, 520px);
  position: absolute;
  top: 13%;
  right: 8%;
}

.section-inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(330px, 390px);
  align-items: center;
  gap: clamp(48px, 6vw, 96px);
  width: 100%;
  max-width: var(--container-max);
  min-height: min(100svh, 760px); /* 不再强制整屏居中，减少顶部空洞 */
  margin: 0 auto;
}

.kicker {
  color: var(--text-sub);
  letter-spacing: 0.12em;
  margin: 0 0 14px;
  font-size: clamp(14px, 1vw, 17px);
}

.intro {
  align-self: center;
}

.intro h2 {
  color: var(--text-main);
  letter-spacing: -0.055em;
  text-transform: uppercase;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin: 0;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: clamp(62px, 6.6vw, 112px);
  font-weight: 500;
  line-height: 0.84;
  gap: 16px;
}

/* GOOD 高亮：当文字用，浅色下用 accent-fg */
.intro h2 .accent {
  color: var(--accent-fg);
}

.brand {
  color: #0a1109;
  background: var(--accent);
  letter-spacing: 0.04em;
  border-radius: 999px;
  outline: none;
  align-items: center;
  gap: 9px;
  min-width: 132px;
  height: 40px;
  margin-top: clamp(28px, 4vh, 42px);
  padding: 0 18px 0 8px;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 14px;
  font-weight: 700;
  transition:
    box-shadow 0.26s,
    transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
  display: inline-flex;
  box-shadow: 0 10px 32px #c9ff1a2e;
}
.brand img {
  border-radius: 50%;
  place-items: center;
  width: 28px;
  height: 28px;
  display: grid;
  overflow: hidden;
}
.brand span {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 2px;
}

.title-animate .line {
  display: inline-block;
}
.title-animate .char {
  display: inline-block;
  cursor: pointer;
  transition:
    transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1),
    color 0.28s ease,
    text-shadow 0.28s ease;
}

.char-micro {
  transform-origin: center center;
  animation-play-state: paused;
}
.title-animate:hover .char-micro {
  animation-play-state: running;
}

.char-micro[data-index='0'] {
  animation: micro1 0.72s ease-in-out infinite alternate;
}
.char-micro[data-index='1'] {
  animation: micro2 0.66s ease-in-out infinite alternate;
}
.char-micro[data-index='2'] {
  animation: micro3 0.8s ease-in-out infinite alternate;
}
.char-micro[data-index='3'] {
  animation: micro4 0.64s ease-in-out infinite alternate;
}
.char-micro[data-index='4'] {
  animation: micro5 0.76s ease-in-out infinite alternate;
}
.char-micro[data-index='5'] {
  animation: micro1 0.68s ease-in-out infinite alternate;
}
.char-micro[data-index='6'] {
  animation: micro2 0.74s ease-in-out infinite alternate;
}
.char-micro[data-index='7'] {
  animation: micro3 0.82s ease-in-out infinite alternate;
}
.char-micro[data-index='8'] {
  animation: micro4 0.7s ease-in-out infinite alternate;
}
.char-micro[data-index='9'] {
  animation: micro5 0.78s ease-in-out infinite alternate;
}
.char-micro[data-index='10'] {
  animation: micro1 0.62s ease-in-out infinite alternate;
}
.char-micro[data-index='11'] {
  animation: micro2 0.84s ease-in-out infinite alternate;
}
.char-micro[data-index='12'] {
  animation: micro3 0.7s ease-in-out infinite alternate;
}
.char-micro[data-index='13'] {
  animation: micro4 0.74s ease-in-out infinite alternate;
}
.char-micro[data-index='14'] {
  animation: micro5 0.66s ease-in-out infinite alternate;
}
.char-micro[data-index='15'] {
  animation: micro1 0.8s ease-in-out infinite alternate;
}
.char-micro[data-index='16'] {
  animation: micro2 0.72s ease-in-out infinite alternate;
}
.char-micro[data-index='17'] {
  animation: micro3 0.68s ease-in-out infinite alternate;
}

@keyframes micro1 {
  0% {
    transform: translate(0, 0) rotate(0deg);
  }
  100% {
    transform: translate(-3px, -4px) rotate(-1deg);
  }
}
@keyframes micro2 {
  0% {
    transform: translate(0, 0) rotate(0deg);
  }
  100% {
    transform: translate(3px, -2px) rotate(0.8deg);
  }
}
@keyframes micro3 {
  0% {
    transform: translate(0, 0) rotate(0deg);
  }
  100% {
    transform: translate(-2px, 4px) rotate(-0.6deg);
  }
}
@keyframes micro4 {
  0% {
    transform: translate(0, 0) rotate(0deg);
  }
  100% {
    transform: translate(4px, 3px) rotate(1.2deg);
  }
}
@keyframes micro5 {
  0% {
    transform: translate(0, 0) rotate(0deg);
  }
  100% {
    transform: translate(-1px, -3px) rotate(0.5deg);
  }
}

.title-animate .char:hover {
  color: var(--accent-fg);
  text-shadow:
    0 0 12px var(--accent-border),
    0 0 22px var(--accent-border);
}

.arrow-right {
  display: inline-block;
  font-size: 24px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.good-animate {
  display: inline-block;
}
.good-char {
  display: inline-block;
  color: var(--accent-fg);
  text-shadow: 0 0 6px var(--accent-border);
  animation: goodScaleLoop 6s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
  animation-delay: var(--delay, 0s);
}
@keyframes goodScaleLoop {
  0% {
    transform: scale(1);
  }
  25% {
    transform: scale(1.18);
  }
  42% {
    transform: scale(0.94);
  }
  60% {
    transform: scale(1.06);
  }
  100% {
    transform: scale(1);
  }
}

.panel {
  background: var(--bg-card);
  border: 1px solid var(--card-border);
  border-radius: 26px;
  min-height: 460px;
  padding: var(--space-4);
  position: relative;
  box-shadow:
    0 34px 90px #00000057,
    inset 0 1px #ffffff14;
}
html.light .panel {
  box-shadow:
    0 34px 90px #00000014,
    inset 0 1px #ffffffcc;
}

.panel .topline {
  color: var(--accent-fg);
  letter-spacing: 0.08em;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 12px;
  font-weight: 700;
  display: flex;
}

.list > div {
  border-bottom: 1px solid var(--experience-line);
  grid-template-columns: 74px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  padding: 13px 0;
  display: grid;
}
.list dt {
  color: var(--text-sub);
  font-size: 12px;
}
.list dd {
  color: var(--text-main);
  letter-spacing: 0.015em;
  overflow-wrap: anywhere;
  min-width: 0;
  margin: 0;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: clamp(13px, 1vw, 16px);
  font-weight: 500;
}
.list a:hover {
  color: var(--accent-fg);
}

.qr-block {
  margin-top: 25px;
}
.qr-block > p {
  color: var(--text-sub);
  letter-spacing: 0.08em;
  margin: 0 0 13px;
  font-family:
    DIN Pro,
    Arial,
    Helvetica,
    sans-serif;
  font-size: 9px;
  font-weight: 500;
}
.qr-frame {
  background: #f7f8f3;
  border: 1px solid var(--accent-border);
  border-radius: 16px;
  width: 148px;
  padding: 8px;
  box-shadow: 0 14px 34px #00000040;
}
.qr-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

@media (max-width: 768px) {
  .section-inner {
    grid-template-columns: 1fr;
    gap: var(--space-5);
  }
  .intro h2 {
    font-size: clamp(38px, 9vw, 62px);
  }
  .line {
    display: block;
  }
}
@media (max-width: 480px) {
  .intro h2 {
    font-size: clamp(32px, 8vw, 44px);
  }
}
</style>
