<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { ArrowRight, History, Link2 } from '@lucide/vue'
import { useRouter } from 'vue-router'
import { useContentStore } from '../store'
import type { Career } from '../api'

const store = useContentStore()
const router = useRouter()
const careers = computed<Career[]>(() => store.state.content?.careerList || [])

onMounted(() => store.load())
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">站点信息 / Career</div>
        <h1 class="page-title">工作经历</h1>
        <p class="page-desc">首页「关于我」板块的职业时间线，数据由个人简历统一维护。</p>
      </div>
      <div class="page-actions">
        <button class="el-button el-button--primary el-button--small" @click="router.push('/resume')">
          前往个人简历编辑 <ArrowRight :size="15" />
        </button>
      </div>
    </div>

    <div class="sync-banner">
      <div class="sync-icon"><Link2 :size="18" /></div>
      <div class="sync-copy">
        <strong>此处为只读镜像</strong>
        <span>为避免多处维护造成内容不一致，工作经历已并入「个人简历」。在简历页保存后会自动同步到此处与首页时间线。</span>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2 class="panel-title">职业时间线</h2><p class="panel-subtitle">按首页实际展示顺序呈现</p></div>
        <span class="chip mono">{{ careers.length }} 段经历</span>
      </div>
      <div class="panel-body timeline">
        <div v-for="(item, index) in careers" :key="`${item.company}-${index}`" class="entry">
          <div class="rail"><span class="dot" /><span v-if="index < careers.length - 1" class="line" /></div>
          <div class="entry-body">
            <div class="entry-top">
              <span class="mono period">{{ item.time }}</span>
              <h3 class="company">{{ item.company }}</h3>
              <span class="chip chip-accent">{{ item.role }}</span>
            </div>
            <p class="desc">{{ item.desc }}</p>
          </div>
        </div>
        <div v-if="!careers.length" class="empty"><History :size="28" /><span>暂无工作经历，请在个人简历页添加</span></div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sync-banner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  margin-bottom: 18px;
  border: 1px solid rgba(200, 179, 141, 0.22);
  border-radius: 14px;
  background: linear-gradient(100deg, rgba(200, 179, 141, 0.07), rgba(16, 25, 38, 0.5));
}
.sync-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 10px;
  background: rgba(200, 179, 141, 0.12);
  color: #c8b38d;
}
.sync-copy { display: flex; flex-direction: column; gap: 3px; }
.sync-copy strong { color: #e8f5c0; font-size: 13px; }
.sync-copy span { color: rgba(255, 255, 255, 0.5); font-size: 11px; line-height: 1.6; }
.timeline { padding-top: 6px; }
.entry { display: flex; gap: 16px; }
.rail { position: relative; display: flex; width: 12px; flex: none; flex-direction: column; align-items: center; padding-top: 6px; }
.dot { width: 9px; height: 9px; flex: none; border: 2px solid var(--accent); border-radius: 50%; background: var(--bg); box-shadow: 0 0 0 3px var(--accent-soft); }
.line { width: 1px; flex: 1; margin-top: 6px; background: var(--line-strong); }
.entry-body { flex: 1; padding: 0 0 26px; }
.entry-top { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.period { color: var(--accent); font-size: 11px; }
.company { margin: 0; font-size: 15px; font-weight: 600; }
.desc { max-width: 820px; margin: 12px 0 0; color: var(--muted); font-size: 12px; line-height: 1.75; }
</style>
