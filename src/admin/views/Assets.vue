<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Save, AppWindow, UserRound, QrCode, Video } from '@lucide/vue'
import { useContentStore } from '../store'
import ImageField from '../components/ImageField.vue'
import type { SiteAssets } from '../api'

const store = useContentStore()
const draft = reactive<SiteAssets>({ logo: '', avatar: '', contactQr: '', heroVideo: '' })
const loaded = ref(false)

const items = [
  { key: 'logo' as const, label: '品牌 Logo', desc: '导航、栏目页与联系区展示的品牌标识', icon: AppWindow, accept: 'image/*', video: false },
  { key: 'avatar' as const, label: '个人头像', desc: '首页「关于我」区域的肖像图', icon: UserRound, accept: 'image/*', video: false },
  { key: 'contactQr' as const, label: '联系二维码', desc: '首页联系板块展示的微信二维码', icon: QrCode, accept: 'image/*', video: false },
  { key: 'heroVideo' as const, label: '首页背景视频', desc: '首页 Hero 区域的全屏背景视频', icon: Video, accept: 'video/*', video: true },
]

onMounted(async () => {
  await store.load()
  const assets = store.state.content?.siteAssets
  if (assets) Object.assign(draft, assets)
  loaded.value = true
})

async function save() {
  const ok = await store.save('siteAssets', { ...draft })
  ok ? ElMessage.success('站点资源已保存，刷新前台即可生效') : ElMessage.error(store.state.error || '保存失败')
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">站点信息 / Assets</div>
        <h1 class="page-title">站点资源</h1>
        <p class="page-desc">集中管理前台硬编码的图片与视频。上传新文件后保存，刷新首页即可替换展示。</p>
      </div>
      <div class="page-actions">
        <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving || !loaded" @click="save">
          <Save :size="14" /> 保存全部资源
        </button>
      </div>
    </div>

    <div class="grid grid-2">
      <section v-for="item in items" :key="item.key" class="panel asset-card">
        <div class="panel-head">
          <div class="asset-heading">
            <span class="asset-icon"><component :is="item.icon" :size="17" /></span>
            <div>
              <h2 class="panel-title">{{ item.label }}</h2>
              <p class="panel-subtitle">{{ item.desc }}</p>
            </div>
          </div>
          <span class="chip mono">{{ item.key }}</span>
        </div>
        <div class="panel-body">
          <ImageField
            v-model="draft[item.key]"
            :accept="item.accept"
            :video="item.video"
            :label="item.video ? '视频文件路径' : '图片文件路径'"
          />
        </div>
      </section>
    </div>

    <div class="panel note">
      <AppWindow :size="15" />
      <span>所有文件保存在 <code class="mono">/public/</code> 目录下。替换后旧文件仍会保留，可在「媒体资源」中清理。</span>
    </div>
  </div>
</template>

<style scoped>
.asset-heading {
  display: flex;
  align-items: center;
  gap: 12px;
}

.asset-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: none;
  border: 1px solid var(--accent-line);
  border-radius: 9px;
  background: var(--accent-soft);
  color: var(--accent);
}

.note {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 14px 18px;
  color: var(--muted);
  font-size: 11px;
}

.note code {
  color: var(--accent);
}
</style>
