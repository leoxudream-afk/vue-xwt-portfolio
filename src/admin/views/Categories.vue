<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Pencil, Trash2, LayoutGrid, ExternalLink, TriangleAlert } from '@lucide/vue'
import { useContentStore } from '../store'
import ImageField from '../components/ImageField.vue'
import type { Category } from '../api'

const store = useContentStore()
const categories = computed<Category[]>(() => store.state.content?.workCategories || [])
const works = computed(() => store.state.content?.galleryWorks || [])
const annualCount = computed(() =>
  (store.state.content?.annualShowcase || []).reduce((sum, group) => sum + group.items.length, 0),
)
const collectionCount = computed(() => store.state.content?.portfolioCollections?.length || 0)

const SYSTEM_IDS = ['special', 'portfolio']

// 不同栏目内容来源不同，避免统一显示「关联作品 0」造成误导
function contentOf(category: Category) {
  if (category.id === 'special') {
    return { count: annualCount.value, label: '年度内容', type: '年度作品集' }
  }
  if (category.id === 'portfolio') {
    return { count: collectionCount.value, label: '套作品集', type: '作品集' }
  }
  return { count: category.works?.length || 0, label: '件作品', type: '作品列表' }
}

const drawer = ref(false)
const editingId = ref('')
const capabilitiesText = ref('')
const draft = reactive<Category>({
  id: '', no: '', badge: '', title: '', titleEn: '', slogan: '', intro: '', cover: '', works: [], capabilities: [], visible: true,
})
const badgeOptions = computed(() => {
  const all = [
    ...categories.value.map((c) => c.badge),
    ...(store.state.content?.personalWorks || []).map((w) => w.tag),
    draft.badge,
  ]
  return [...new Set(all.filter(Boolean))]
})

function generateCategoryId() {
  const used = new Set(categories.value.map((item) => item.id))
  let index = 1
  while (used.has(`category-${String(index).padStart(2, '0')}`)) index += 1
  return `category-${String(index).padStart(2, '0')}`
}

function openCreate() {
  editingId.value = ''
  const maxNo = categories.value.reduce((max, item) => Math.max(max, Number(item.no) || 0), 0)
  Object.assign(draft, {
    id: generateCategoryId(), no: String(maxNo + 1).padStart(2, '0'), badge: '', title: '',
    titleEn: '', slogan: '', intro: '', cover: '/images/', works: [], capabilities: [], visible: true,
  })
  capabilitiesText.value = ''
  drawer.value = true
}

function openEdit(category: Category) {
  editingId.value = category.id
  Object.assign(draft, JSON.parse(JSON.stringify(category)))
  draft.visible = category.visible !== false
  capabilitiesText.value = category.capabilities.join('\n')
  drawer.value = true
}

async function save() {
  const id = draft.id.trim()
  if (!id || !draft.title.trim()) return ElMessage.warning('请填写栏目 ID 与名称')
  if (!/^[a-z0-9-]+$/.test(id)) {
    return ElMessage.warning('栏目 ID 只能使用小写字母、数字和连字符，否则前台无法访问')
  }
  if (categories.value.some((item) => item.id === id && item.id !== editingId.value)) {
    return ElMessage.warning('栏目 ID 已存在')
  }
  draft.id = id
  const record: Category = {
    ...JSON.parse(JSON.stringify(draft)),
    works: [...draft.works],
    capabilities: capabilitiesText.value.split('\n').map((item) => item.trim()).filter(Boolean),
  }
  const next = [...categories.value]
  const index = next.findIndex((item) => item.id === editingId.value)
  if (index >= 0) next[index] = record
  else next.push(record)
  const ok = await store.save('workCategories', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  drawer.value = false
  ElMessage.success('栏目已保存')
}

async function remove(category: Category) {
  const isSystem = SYSTEM_IDS.includes(category.id)
  const hint = isSystem
    ? `「${category.title}」是系统栏目，删除后前台对应内容将无法访问。首页入口也不会自动删除，确认继续？`
    : `删除栏目「${category.title}」？首页对应的作品入口不会被删除。`
  try {
    await ElMessageBox.confirm(hint, '删除栏目', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  const ok = await store.save('workCategories', categories.value.filter((item) => item.id !== category.id))
  if (ok) ElMessage.success('栏目已删除')
  else ElMessage.error(store.state.error || '删除失败')
}

async function toggleVisible(category: Category, value: boolean) {
  const next = categories.value.map((item) =>
    item.id === category.id ? { ...item, visible: value } : item,
  )
  const ok = await store.save('workCategories', next)
  if (ok) ElMessage.success(`「${category.title}」已${value ? '显示' : '隐藏'}`)
  else ElMessage.error(store.state.error || '保存失败')
}

onMounted(() => store.load())
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">站点信息 / Categories</div>
        <h1 class="page-title">栏目管理</h1>
        <p class="page-desc">管理前台作品栏目。栏目 ID 对应访问路径 <code class="mono">#/works/{id}</code>，保存后前台立即可用。</p>
      </div>
      <div class="page-actions">
        <a class="el-button el-button--small" href="/index.html" target="_blank" rel="noopener">
          <ExternalLink :size="14" /> 查看站点
        </a>
        <button class="el-button el-button--primary el-button--small" @click="openCreate"><Plus :size="15" /> 新建栏目</button>
      </div>
    </div>

    <div class="grid grid-3">
      <div class="panel stat-card">
        <div class="stat-top"><span>栏目总数</span><span class="stat-icon"><LayoutGrid :size="16" /></span></div>
        <div class="stat-value">{{ categories.length }}<small>个</small></div>
        <div class="stat-foot">前台导航中的作品分类</div>
      </div>
      <div class="panel stat-card">
        <div class="stat-top"><span>关联作品</span><span class="stat-icon"><LayoutGrid :size="16" /></span></div>
        <div class="stat-value">{{ works.length }}<small>件</small></div>
        <div class="stat-foot">作品库中的项目总数</div>
      </div>
      <div class="panel stat-card">
        <div class="stat-top"><span>系统栏目</span><span class="stat-icon"><TriangleAlert :size="16" /></span></div>
        <div class="stat-value">{{ SYSTEM_IDS.length }}<small>个</small></div>
        <div class="stat-foot">年度作品集 / 作品集，内容独立</div>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head toolbar">
        <div>
          <h2 class="panel-title">全部栏目</h2>
          <p class="panel-subtitle">前台路径为 <code class="mono">#/works/{id}</code>，点击路径可新窗口预览</p>
        </div>
        <span class="chip mono">{{ categories.length }} 个栏目</span>
      </div>
      <div class="table-wrap">
        <el-table :data="categories" row-key="id" v-loading="store.state.loading" style="width: 100%">
          <el-table-column label="封面" width="86">
            <template #default="{ row }">
              <img class="thumb" :src="row.cover" :alt="row.title" />
            </template>
          </el-table-column>
          <el-table-column label="栏目名称" min-width="240">
            <template #default="{ row }">
              <div class="cell-title">
                {{ row.title }}
                <span v-if="SYSTEM_IDS.includes(row.id)" class="chip chip-accent">系统</span>
              </div>
              <div class="cell-sub mono">{{ row.titleEn }} · {{ row.badge }}</div>
            </template>
          </el-table-column>
          <el-table-column label="访问路径" width="170">
            <template #default="{ row }">
              <a class="route-link mono" :href="`/index.html#/works/${row.id}`" target="_blank" rel="noopener" :title="`预览 ${row.title}`">
                #/works/{{ row.id }} <ExternalLink :size="12" />
              </a>
            </template>
          </el-table-column>
          <el-table-column label="内容来源" width="130">
            <template #default="{ row }"><span class="chip">{{ contentOf(row).type }}</span></template>
          </el-table-column>
          <el-table-column label="内容数量" width="120" align="center">
            <template #default="{ row }">
              <span class="mono">{{ contentOf(row).count }}</span>
              <span class="unit">{{ contentOf(row).label }}</span>
            </template>
          </el-table-column>
          <el-table-column label="能力标签" min-width="200">
            <template #default="{ row }">
              <div class="chip-list"><span v-for="item in row.capabilities.slice(0, 2)" :key="item" class="chip">{{ item }}</span></div>
            </template>
          </el-table-column>
          <el-table-column label="展示" width="90" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.visible !== false"
                @change="toggleVisible(row, $event)"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="110" align="right">
            <template #default="{ row }">
              <div class="row-actions">
                <button class="mini" title="编辑" @click="openEdit(row)"><Pencil :size="14" /></button>
                <button class="mini danger" title="删除" @click="remove(row)"><Trash2 :size="14" /></button>
              </div>
            </template>
          </el-table-column>
          <template #empty><div class="empty"><LayoutGrid :size="28" /><span>暂无栏目</span></div></template>
        </el-table>
      </div>
    </section>

    <el-drawer v-model="drawer" :title="editingId ? '编辑栏目' : '新建栏目'" size="min(580px, 100%)" destroy-on-close>
      <div class="field-grid">
        <div>
          <label class="field-label">栏目 ID *</label>
          <el-input v-model="draft.id" disabled placeholder="自动生成" />
          <div class="field-hint">新建时自动生成，仅小写字母、数字和连字符；对应前台路径 #/works/{id}，创建后不可修改。</div>
        </div>
        <div>
          <label class="field-label">编号</label>
          <el-input v-model="draft.no" placeholder="01" />
        </div>
        <div class="field-full">
          <label class="field-label">前台展示</label>
          <el-switch v-model="draft.visible" active-text="显示" inactive-text="隐藏" />
          <div class="field-hint">关闭后首页入口与栏目页将不再展示该栏目。</div>
        </div>
        <div>
          <label class="field-label">中文名称 *</label>
          <el-input v-model="draft.title" placeholder="企业级后台系统" />
        </div>
        <div>
          <label class="field-label">英文名称</label>
          <el-input v-model="draft.titleEn" placeholder="Admin Systems" />
        </div>
        <div>
          <label class="field-label">徽标文字</label>
          <el-select v-model="draft.badge" filterable allow-create default-first-option placeholder="选择徽标" class="full-width">
            <el-option v-for="badge in badgeOptions" :key="badge" :label="badge" :value="badge" />
          </el-select>
        </div>
        <div class="field-full">
          <ImageField v-model="draft.cover" label="栏目封面" />
        </div>
        <div class="field-full">
          <label class="field-label">栏目标语</label>
          <el-input v-model="draft.slogan" placeholder="让复杂业务，变得清晰可控" />
        </div>
        <div class="field-full">
          <label class="field-label">栏目介绍</label>
          <el-input v-model="draft.intro" type="textarea" :rows="3" />
        </div>
        <div class="field-full">
          <label class="field-label">关联作品</label>
          <el-select v-model="draft.works" multiple filterable placeholder="选择作品" style="width: 100%">
            <el-option v-for="work in works" :key="work.id" :label="work.title" :value="work.id" />
          </el-select>
          <div class="field-hint">对应前台栏目页展示的作品网格；年度作品集使用独立的年度内容。</div>
        </div>
        <div class="field-full">
          <label class="field-label">能力标签</label>
          <el-input v-model="capabilitiesText" type="textarea" :rows="3" placeholder="每行一个标签" />
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer">
          <button class="el-button el-button--small" @click="drawer = false">取消</button>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="save">保存栏目</button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.page-desc code { color: var(--accent); }
.table-wrap { overflow-x: auto; padding: 4px 12px 0; }
.cell-title { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; }
.cell-sub { margin-top: 3px; color: var(--faint); font-size: 11px; }
.route-link { display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font-size: 11px; }
.route-link:hover { text-decoration: underline; }
.unit { margin-left: 4px; color: var(--faint); font-size: 10px; }
.row-actions { display: flex; justify-content: flex-end; gap: 5px; }
.mini { display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); }
.mini:hover { border-color: var(--accent-line); color: var(--accent); }
.mini.danger:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }
.full-width { width: 100%; }
</style>
