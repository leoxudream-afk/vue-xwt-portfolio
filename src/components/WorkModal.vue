<template>
  <div
    v-if="visible"
    class="modal-overlay"
    role="dialog"
    aria-modal="true"
    aria-labelledby="work-modal-title"
    @click="close"
  >
    <div
      class="modal-content"
      @click.stop
    >
      <button
        ref="closeBtn"
        class="modal-close"
        aria-label="关闭详情"
        @click="close"
      >
        ×
      </button>

      <div class="modal-scroll-wrap">
        <img
          v-if="work?.img"
          :src="imgSrc(work.img)"
          :srcset="imgSrcSet(work.img)"
          sizes="(max-width: 768px) 92vw, 860px"
          :data-original="work.img"
          :alt="`${work.title}项目封面`"
          class="cover-img"
          decoding="async"
          @error="fallbackToOriginal"
        />
        <h3
          v-if="work"
          id="work-modal-title"
          class="work-title"
        >
          {{ work.title }}
        </h3>

        <div
          v-if="work"
          class="work-detail"
        >
          <div
            class="tag-group"
            v-if="work.tags && work.tags.length"
          >
            <span
              class="tag"
              v-for="tag in work.tags"
              :key="tag"
              >{{ tag }}</span
            >
          </div>
          <div
            class="info-line"
            v-if="work.year || work.role"
          >
            <span v-if="work.year">{{ work.year }}</span>
            <span
              v-if="work.role"
              class="work-role"
              >｜{{ work.role }}</span
            >
          </div>
          <div
            v-if="work.roleDetail"
            class="role-collab"
          >
            <span class="role-collab-label">角色与协作</span>
            <span class="role-collab-text">{{ work.roleDetail }}</span>
          </div>

          <div class="desc">{{ work.desc }}</div>

          <div
            v-if="hasStory"
            class="case-story"
          >
            <section
              v-for="item in storySections"
              :key="item.key"
              class="story-item"
            >
              <h4 class="story-label">{{ item.label }}</h4>
              <template v-if="item.key === 'decisions'">
                <ol class="decision-list">
                  <li
                    v-for="(decision, index) in work.decisions"
                    :key="index"
                  >
                    <span class="decision-no">{{ index + 1 }}</span>
                    <span class="decision-text">{{ decision }}</span>
                  </li>
                </ol>
              </template>
              <p
                v-else
                class="story-text"
              >{{ work[item.key] }}</p>
            </section>
          </div>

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

          <div
            class="gallery"
            v-if="work.gallery && work.gallery.length"
          >
            <p class="gallery-title">项目详情图（上下滑动查看）</p>
            <div class="gallery-list">
              <img
                v-for="(pic, index) in work.gallery"
                :key="index"
                :src="imgSrc(pic)"
                :srcset="imgSrcSet(pic)"
                sizes="(max-width: 768px) 92vw, 860px"
                :data-original="pic"
                :alt="`${work.title}界面详情图 ${index + 1}`"
                class="gallery-img"
                loading="lazy"
                decoding="async"
                @error="fallbackToOriginal"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import { ExternalLink, ArrowUpRight } from '@lucide/vue'
import { imgSrc, imgSrcSet } from '../utils/image.js'

// WebP 缺失时（如后台刚上传尚未跑优化脚本）回退到原始图片
function fallbackToOriginal(event) {
  const el = event.target
  if (el.dataset.fallbackDone) return
  el.dataset.fallbackDone = '1'
  el.srcset = ''
  el.src = el.dataset.original || el.src
}

const props = defineProps({
  visible: { type: Boolean, default: false },
  work: { type: Object, default: null },
})
const emit = defineEmits(['close'])

const closeBtn = ref(null)
let lastFocused = null

const storySections = [
  { key: 'context', label: '业务背景' },
  { key: 'challenge', label: '关键难点' },
  { key: 'decisions', label: '关键决策' },
  { key: 'outcome', label: '结果与验证' },
  { key: 'roleDetail', label: '我的角色' },
]
const hasStory = computed(() =>
  storySections.some((item) => {
    if (!props.work) return false
    const value = props.work[item.key]
    return Array.isArray(value) ? value.length > 0 : Boolean(value)
  }),
)
const close = () => {
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape') close()
}
watch(
  () => props.visible,
  async (visible) => {
    document.body.style.overflow = visible ? 'hidden' : ''
    if (visible) {
      lastFocused = document.activeElement
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      closeBtn.value?.focus()
    } else {
      window.removeEventListener('keydown', onKeydown)
      lastFocused?.focus?.()
      lastFocused = null
    }
  },
)
onUnmounted(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
  overflow: hidden;
}
html.light .modal-overlay {
  background: rgba(0, 0, 0, 0.55);
}
.modal-content {
  position: relative;
  max-width: 900px;
  width: 100%;
  height: 85vh;
  background: var(--bg-card);
  border-radius: var(--radius);
  padding: 0;
  display: flex;
  flex-direction: column;
}
html.light .modal-content {
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.18);
}
.modal-scroll-wrap {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.cover-img {
  width: 100%;
  max-height: 60vh;
  object-fit: contain;
  border-radius: 8px;
}
.work-title {
  margin-top: 16px;
  color: var(--text-main);
  margin-bottom: 12px;
  text-align: center;
  letter-spacing: 0.02em;
  font-size: clamp(25px, 1.7vw, 32px);
  font-weight: 700;
  line-height: 1.12;
}
.work-detail {
  margin-top: 16px;
  text-align: left;
}
.tag-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.tag {
  padding: 4px 10px;
  background: var(--accent-soft);
  color: var(--accent-fg);
  font-size: 12px;
  border-radius: 999px;
}
.info-line {
  font-size: 12px;
  color: var(--text-sub);
  margin-bottom: 12px;
}
.work-role {
  color: var(--text-main);
}
.role-collab {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 16px;
  padding: 10px 12px;
  border: 1px solid var(--accent-border);
  border-radius: 8px;
  background: var(--accent-soft);
}
.role-collab-label {
  flex: 0 0 auto;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--accent);
  color: #000;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.6;
}
.role-collab-text {
  flex: 1;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-main);
}
.desc {
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-main);
  margin-bottom: 20px;
}
.case-story {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 24px;
  padding: 20px 0 4px;
  border-top: 1px solid var(--border-weak, rgba(255, 255, 255, 0.1));
}
.story-item {
  position: relative;
  padding-left: 18px;
}
.story-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 1px;
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: var(--accent);
}
.story-label {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--accent-fg);
}
.story-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-main);
  text-align: justify;
}
.decision-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.decision-list li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-main);
  text-align: justify;
}
.decision-no {
  flex: 0 0 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent-fg);
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.decision-text {
  flex: 1;
}
.work-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  margin-bottom: 20px;
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-fg);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: transform 0.18s, box-shadow 0.18s;
}
.work-link:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(57, 255, 130, 0.18);
}
.work-link svg:last-child {
  margin-left: 2px;
}
.gallery-title {
  font-size: 14px;
  color: var(--text-weak);
  margin-bottom: 12px;
}
.gallery-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.gallery-img {
  width: 100%;
  border-radius: 8px;
  object-fit: contain;
}
.modal-close {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 44px;
  height: 44px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 50%;
  color: var(--text-main);
  font-size: 24px;
  cursor: pointer;
  line-height: 1;
  z-index: 2;
}
html.light .modal-close {
  background: rgba(0, 0, 0, 0.08);
}
.modal-close:hover {
  background: var(--accent);
  color: #000;
}
@media (max-width: 768px) {
  .modal-overlay {
    padding: 16px;
  }
  .modal-content {
    height: 90vh;
  }
}
</style>
