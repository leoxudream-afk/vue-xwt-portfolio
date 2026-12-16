<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, AppWindow, Star, Video } from '@lucide/vue'
import { useContentStore } from '../store'
import ImageField from '../components/ImageField.vue'
import type { PersonalWork } from '../api'

const store = useContentStore()
const entries = computed<PersonalWork[]>(() => store.state.content?.personalWorks || [])
const categories = computed(() => store.state.content?.workCategories || [])
const heroVideo = ref('')
type EntryTab = 'entries' | 'video'
const tabs: { key: EntryTab; label: string }[] = [
  { key: 'entries', label: '作品入口' },
  { key: 'video', label: '首页视频' },
]
const activeTab = ref<EntryTab>('entries')

const drawer = ref(false)
const editingId = ref('')
const draft = reactive<PersonalWork>({ id: '', category: '', tag: '', title: '', desc: '', img: '', featured: false })
const tagOptions = computed(() => [...new Set([...entries.value.map((item) => item.tag), ...categories.value.map((c) => c.badge), draft.tag].filter(Boolean))])

function nextId() {
  const max = entries.value.reduce((acc, item) => {
    const num = Number.parseInt(item.id, 10)
    return Number.isNaN(num) ? acc : Math.max(acc, num)
  }, 0)
  return String(max + 1).padStart(2, '0')
}

function openCreate() {
  editingId.value = ''
  Object.assign(draft, {
    id: nextId(),
    category: categories.value[0]?.id || '',
    tag: '', title: '', desc: '', img: '/images/', featured: false,
  })
  drawer.value = true
}

function openEdit(entry: PersonalWork) {
  editingId.value = entry.id
  Object.assign(draft, JSON.parse(JSON.stringify(entry)), { featured: !!entry.featured })
  drawer.value = true
}

async function save() {
  if (!draft.title.trim() || !draft.category) return ElMessage.warning('请填写名称并选择栏目')
  const record: PersonalWork = { ...draft, featured: !!draft.featured }
  let next = [...entries.value]
  const index = next.findIndex((item) => item.id === editingId.value)
  if (index >= 0) next[index] = record
  else next.push(record)
  if (record.featured) {
    next = [record, ...next.filter((item) => item.id !== record.id)]
  }
  const ok = await store.save('personalWorks', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  drawer.value = false
  ElMessage.success(record.featured ? '已保存并设为优先展示' : '作品入口已保存')
}

async function toggleFeatured(entry: PersonalWork) {
  const record = { ...entry, featured: !entry.featured }
  let next = entries.value.map((item) => (item.id === entry.id ? record : item))
  if (record.featured) {
    next = [record, ...next.filter((item) => item.id !== entry.id)]
  }
  await store.save('personalWorks', next)
}

async function remove(entry: PersonalWork) {
  try {
    await ElMessageBox.confirm(`删除入口「${entry.title}」？`, '删除确认', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  const ok = await store.save('personalWorks', entries.value.filter((item) => item.id !== entry.id))
  if (ok) ElMessage.success('入口已删除')
  else ElMessage.error(store.state.error || '删除失败')
}

async function move(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= entries.value.length) return
  const next = [...entries.value]
  const current = next[index]
  const swapped = next[target]
  if (!current || !swapped) return
  next[index] = swapped
  next[target] = current
  await store.save('personalWorks', next)
}

async function saveHeroVideo(value?: string) {
  if (typeof value === 'string') heroVideo.value = value
  const current = store.state.content?.siteAssets
  if (!current) return ElMessage.error('站点资源尚未加载')
  const ok = await store.save('siteAssets', { ...current, heroVideo: heroVideo.value })
  if (ok) ElMessage.success('首页背景视频已更新，刷新前台即可查看')
  else ElMessage.error(store.state.error || '保存失败')
}

onMounted(async () => {
  await store.load()
  heroVideo.value = store.state.content?.siteAssets?.heroVideo || ''
})
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">站点信息 / Entries</div>
        <h1 class="page-title">首页作品入口</h1>
        <p class="page-desc">首页「个人作品」板块的分类引导卡片，点击后跳转到对应栏目。</p>
      </div>
      <div class="page-actions" v-if="activeTab === 'entries'">
        <button class="el-button el-button--primary el-button--small" @click="openCreate"><Plus :size="15" /> 新建入口</button>
      </div>
    </div>

    <div class="editor-tabs" role="tablist" aria-label="首页配置分类">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="editor-tab"
        :class="{ active: activeTab === tab.key }"
        role="tab"
        :aria-selected="activeTab === tab.key"
        @click="activeTab = tab.key"
      >{{ tab.label }}</button>
    </div>

    <section v-if="activeTab === 'video'" class="panel hero-video-panel">
      <div class="panel-head">
        <div class="hero-video-heading">
          <span class="hero-video-icon"><Video :size="17" /></span>
          <div>
            <h2 class="panel-title">首页背景视频</h2>
            <p class="panel-subtitle">上传或从素材库选择后自动保存，刷新前台即可生效</p>
          </div>
        </div>
      </div>
      <div class="panel-body video-editor">
        <ImageField
          :model-value="heroVideo"
          video
          accept="video/*"
          label="视频文件"
          hint="支持 MP4 / WebM / MOV；选择后自动保存"
          @update:model-value="saveHeroVideo"
        />
      </div>
    </section>

    <template v-if="activeTab === 'entries'">
    <div class="grid grid-3">
      <article
        v-for="(entry, index) in entries"
        :key="entry.id"
        class="panel card"
        :class="{ featured: entry.featured }"
      >
        <div class="cover">
          <img :src="entry.img" :alt="entry.title" />
          <span v-if="entry.featured" class="featured-badge"><Star :size="12" fill="currentColor" /> 优先展示</span>
        </div>
        <div class="card-body">
          <div class="card-top">
            <span class="mono number">{{ entry.id }}</span>
            <span class="chip chip-accent">{{ entry.tag }}</span>
          </div>
          <h2 class="card-title">{{ entry.title }}</h2>
          <p class="card-desc">{{ entry.desc }}</p>
          <code class="card-link mono">#/works/{{ entry.category }}</code>
        </div>
        <div class="card-actions">
          <button
            class="mini star"
            :class="{ on: entry.featured }"
            :title="entry.featured ? '取消优先展示' : '设为优先展示'"
            @click="toggleFeatured(entry)"
          ><Star :size="14" :fill="entry.featured ? 'currentColor' : 'none'" /></button>
          <button class="mini" title="前移" @click="move(index, -1)"><ArrowUp :size="14" /></button>
          <button class="mini" title="后移" @click="move(index, 1)"><ArrowDown :size="14" /></button>
          <button class="mini" title="编辑" @click="openEdit(entry)"><Pencil :size="14" /></button>
          <button class="mini danger" title="删除" @click="remove(entry)"><Trash2 :size="14" /></button>
        </div>
      </article>

      <button class="panel add-card" @click="openCreate">
        <Plus :size="26" />
        <span>添加作品入口</span>
      </button>
    </div>

    <div v-if="!entries.length" class="panel empty"><AppWindow :size="28" /><span>暂无作品入口</span></div>
    </template>

    <el-drawer v-model="drawer" :title="editingId ? '编辑作品入口' : '新建作品入口'" size="min(520px, 100%)" destroy-on-close>
      <div class="field-grid">
        <div>
          <label class="field-label">编号</label>
          <el-input v-model="draft.id" placeholder="01" />
        </div>
        <div>
          <label class="field-label">跳转栏目 *</label>
          <el-select v-model="draft.category" style="width: 100%">
            <el-option v-for="category in categories" :key="category.id" :label="`${category.title} (${category.id})`" :value="category.id" />
          </el-select>
        </div>
        <div class="field-full">
          <label class="field-label">标题 *</label>
          <el-input v-model="draft.title" placeholder="企业级后台系统" />
        </div>
        <div class="field-full">
          <label class="field-label">标签</label>
          <el-select v-model="draft.tag" filterable allow-create default-first-option placeholder="选择标签" class="full-width">
            <el-option v-for="tag in tagOptions" :key="tag" :label="tag" :value="tag" />
          </el-select>
        </div>
        <div class="field-full">
          <ImageField v-model="draft.img" label="封面图" />
        </div>
        <div class="field-full">
          <label class="field-label">描述</label>
          <el-input v-model="draft.desc" type="textarea" :rows="3" />
        </div>
        <div class="field-full featured-row">
          <div class="featured-copy">
            <label class="field-label">优先展示</label>
            <span>开启后该入口在前台高亮显示，并排在最前面的突出位置</span>
          </div>
          <el-switch v-model="draft.featured" />
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer">
          <button class="el-button el-button--small" @click="drawer = false">取消</button>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="save">保存入口</button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.card { overflow: hidden; transition: border-color 0.18s, transform 0.18s; }
.card:hover { border-color: var(--accent-line); transform: translateY(-3px); }
.card.featured { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent-soft), 0 8px 24px rgba(57, 255, 130, 0.08); }
.cover { aspect-ratio: 16 / 9; overflow: hidden; background: var(--panel-3); position: relative; }
.cover img { width: 100%; height: 100%; object-fit: cover; }
.featured-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 9px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-fg);
  font-size: 10px;
  font-weight: 700;
}
.card-body { padding: 16px 18px 10px; }
.card-top { display: flex; align-items: center; justify-content: space-between; }
.number { color: var(--accent); font-size: 13px; }
.card-title { margin: 12px 0 6px; font-size: 16px; font-weight: 600; }
.card-desc { min-height: 34px; margin: 0; color: var(--muted); font-size: 12px; line-height: 1.5; }
.card-link { display: block; margin-top: 12px; color: var(--faint); font-size: 10px; }
.card-actions { display: flex; gap: 6px; padding: 12px 18px 16px; border-top: 1px solid var(--line); }
.mini { display: grid; place-items: center; width: 30px; height: 28px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); }
.mini:hover { border-color: var(--accent-line); color: var(--accent); }
.mini.star.on { border-color: var(--accent-line); background: var(--accent-soft); color: var(--accent); }
.mini.danger:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }
.add-card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 320px; border-style: dashed; color: var(--faint); font-size: 12px; }
.add-card:hover { border-color: var(--accent); color: var(--accent); }
.featured-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px; border: 1px solid var(--accent-line); border-radius: 10px; background: var(--accent-soft); }
.featured-copy { display: flex; flex-direction: column; gap: 4px; }
.featured-copy .field-label { margin-bottom: 0; }
.featured-copy span { color: var(--muted); font-size: 11px; }
.full-width { width: 100%; }
.hero-video-panel { margin-bottom: 18px; }
.hero-video-heading { display: flex; align-items: center; gap: 12px; }
.hero-video-icon { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border: 1px solid var(--accent-line); border-radius: 9px; background: var(--accent-soft); color: var(--accent); }
.editor-tabs { display: flex; gap: 4px; width: fit-content; padding: 4px; margin-bottom: 18px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel-2); }
.editor-tab { padding: 9px 20px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); font-size: 12px; cursor: pointer; transition: background 0.18s, color 0.18s; }
.editor-tab:hover { color: var(--text); }
.editor-tab.active { background: var(--accent-soft); color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent-line); }
.video-editor :deep(.picker) { height: min(52vh, 380px); }
.video-editor :deep(.preview) { object-fit: contain; }
</style>
