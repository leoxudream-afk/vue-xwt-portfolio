<template>
  <div
    v-if="visible"
    class="modal-overlay"
    role="dialog"
    aria-modal="true"
    :aria-label="work?.title || '作品详情'"
    @click="close"
  >
    <div
      class="modal-content"
      @click.stop
    >
      <button
        class="modal-close"
        aria-label="关闭详情"
        @click="close"
      >
        ×
      </button>

      <div class="modal-scroll-wrap">
        <img
          v-if="work?.img"
          :src="work.img"
          :alt="work.title"
          class="cover-img"
        />
        <h3
          v-if="work"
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
          <div class="desc">{{ work.desc }}</div>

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
                :src="pic"
                alt="详情图"
                class="gallery-img"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { watch, onUnmounted } from 'vue'
import { ExternalLink, ArrowUpRight } from '@lucide/vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  work: { type: Object, default: null },
})
const emit = defineEmits(['close'])
const close = () => {
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape') close()
}
watch(
  () => props.visible,
  (visible) => {
    document.body.style.overflow = visible ? 'hidden' : ''
    if (visible) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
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
.desc {
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-main);
  margin-bottom: 20px;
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
