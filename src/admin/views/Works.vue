<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  FolderKanban,
  X,
  ExternalLink,
  Link2,
  } from '@lucide/vue'
  import { useContentStore } from '../store'
  import ImageField from '../components/ImageField.vue'
  import MultiImageField from '../components/MultiImageField.vue'
  import { syncAnnualFromWorks } from '../annual'
import type { Work } from '../api'

const store = useContentStore()
const works = computed<Work[]>(() => store.state.content?.galleryWorks || [])

const keyword = ref('')
const yearFilter = ref('')
const page = ref(1)
const pageSize = 8
const selected = ref<Work[]>([])

const drawer = ref(false)
const editingId = ref<number | null>(null)
const galleryPaths = ref<string[]>([])
const draft = reactive<Work>({
  id: 0,
  title: '',
  img: '',
  gallery: [],
  tags: [],
  year: '',
  role: '',
  org: '',
  desc: '',
  context: '',
  challenge: '',
  decisions: ['', '', ''],
  outcome: '',
  roleDetail: '',
  link: '',
  visible: true,
  storyVisible: false,
})

const roleOptions = ['UI/UX设计师', '产品设计', '视觉设计', '交互设计', 'UI设计', '前端开发', '全栈开发', '品牌设计', '动效设计']
const yearOptions = computed(() => {
  const current = String(draft.year || '').trim()
  const all = [...works.value.map((w) => w.year), ...(store.state.content?.portfolioCollections || []).map((c: { year: string }) => c.year), current]
  return [...new Set(all.filter(Boolean))].sort().reverse()
})
const orgOptions = computed(() => {
  const all = works.value.map((w) => w.org).filter(Boolean)
  return [...new Set(all)]
})
const roleSelected = computed<string[]>({
  get: () => draft.role ? draft.role.split(/\s*\/\s*/).filter(Boolean) : ['UI/UX设计师'],
  set: (list) => { draft.role = list.join(' / ') },
})

const years = computed(() => [...new Set(works.value.map((work) => work.year))].sort().reverse())

const filtered = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return works.value.filter((work) => {
    const text = `${work.title} ${work.org} ${work.role} ${work.tags.join(' ')}`.toLowerCase()
    return (!query || text.includes(query)) && (!yearFilter.value || work.year === yearFilter.value)
  })
})

const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))

function nextId() {
  return works.value.reduce((max, work) => Math.max(max, work.id), -1) + 1
}

async function syncAnnual(nextWorks: Work[]) {
  const groups = store.state.content?.annualShowcase || []
  await store.save('annualShowcase', syncAnnualFromWorks(nextWorks, groups))
}

async function toggleVisible(work: Work) {
  const next = works.value.map((item) =>
    item.id === work.id ? { ...item, visible: item.visible === false } : item,
  )
  const ok = await store.save('galleryWorks', next)
  if (ok) {
    await syncAnnual(next)
    ElMessage.success(work.visible === false ? '已恢复展示' : '已隐藏项目')
  } else ElMessage.error(store.state.error || '保存失败')
}

function openCreate() {
  editingId.value = null
  Object.assign(draft, {
    id: nextId(),
    title: '',
    img: '',
    gallery: [],
    tags: [],
    year: String(new Date().getFullYear()),
    role: 'UI/UX设计师',
    org: '',
    desc: '',
    context: '',
    challenge: '',
    decisions: ['', '', ''],
    outcome: '',
    roleDetail: '',
    link: '',
    visible: true,
    storyVisible: false,
  })
  galleryPaths.value = []
  drawer.value = true
}

function openEdit(work: Work) {
  editingId.value = work.id
  const decisions = Array.isArray(work.decisions) ? [...work.decisions] : []
  Object.assign(draft, JSON.parse(JSON.stringify(work)), {
    link: work.link || '',
    decisions: [0, 1, 2].map((i) => decisions[i] || ''),
    storyVisible: work.storyVisible !== false,
  })
  galleryPaths.value = [...(work.gallery || [])]
  drawer.value = true
}

async function save() {
  if (!draft.title.trim()) return ElMessage.warning('请填写项目名称')
  const cover = draft.img.trim()
  if (!cover) return ElMessage.warning('请填写封面图路径')
  const duplicate = works.value.find(
    (work) => work.id !== editingId.value && (work.img === cover || (work.gallery || []).includes(cover)),
  )
  if (duplicate) return ElMessage.warning(`封面图与「${duplicate.title}」重复，请上传独立封面或选择其他图片`)
  const year = String(draft.year || '').trim()
  if (!/^\d{4}$/.test(year)) return ElMessage.warning('请填写 4 位年份，例如 2026')
  const link = String(draft.link || '').trim()
  if (link && !/^https?:\/\//i.test(link) && !link.startsWith('#/')) {
    return ElMessage.warning('项目链接需以 http://、https:// 或 #/ 开头')
  }
  const record: Work = {
    ...JSON.parse(JSON.stringify(draft)),
    img: cover,
    year,
    link,
    tags: [...draft.tags],
    gallery: galleryPaths.value.filter((path) => path && path !== draft.img),
    decisions: draft.decisions.map((item) => String(item || '').trim()).filter(Boolean),
  }
  const next = [...works.value]
  const index = next.findIndex((work) => work.id === record.id)
  if (index >= 0) next[index] = record
  else next.push(record)
  const ok = await store.save('galleryWorks', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  await syncAnnual(next)
  drawer.value = false
  ElMessage.success(editingId.value === null ? '项目已创建' : '项目已更新，已按年份归纳到年度作品集')
}

async function removeOne(work: Work) {
  try {
    await ElMessageBox.confirm(`确认删除「${work.title}」？该操作不可撤销。`, '删除项目', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      confirmButtonClass: 'el-button--danger',
    })
  } catch {
    return
  }
  const categories = (store.state.content?.workCategories || []).map((category) => ({
    ...category,
    works: category.works.filter((id) => id !== work.id),
  }))
  await store.save('workCategories', categories)
  const next = works.value.filter((item) => item.id !== work.id)
  const ok = await store.save('galleryWorks', next)
  if (ok) {
    await syncAnnual(next)
    ElMessage.success('项目已删除')
  } else ElMessage.error(store.state.error || '删除失败')
}

async function removeSelected() {
  if (!selected.value.length) return
  try {
    await ElMessageBox.confirm(`确认删除选中的 ${selected.value.length} 个项目？`, '批量删除', {
      type: 'warning',
      confirmButtonText: '全部删除',
      cancelButtonText: '取消',
      confirmButtonClass: 'el-button--danger',
    })
  } catch {
    return
  }
  const ids = new Set(selected.value.map((work) => work.id))
  const categories = (store.state.content?.workCategories || []).map((category) => ({
    ...category,
    works: category.works.filter((id) => !ids.has(id)),
  }))
  await store.save('workCategories', categories)
  const next = works.value.filter((work) => !ids.has(work.id))
  const ok = await store.save('galleryWorks', next)
  if (ok) {
    await syncAnnual(next)
    selected.value = []
    ElMessage.success('已删除所选项目')
  } else ElMessage.error(store.state.error || '删除失败')
}

async function move(work: Work, direction: -1 | 1) {
  const list = [...works.value]
  const index = list.findIndex((item) => item.id === work.id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= list.length) return
  const current = list[index]
  const swapped = list[target]
  if (!current || !swapped) return
  list[index] = swapped
  list[target] = current
  await store.save('galleryWorks', list)
}

function onSelectionChange(rows: Work[]) {
  selected.value = rows
}

onMounted(() => store.load())
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">内容管理 / Projects</div>
        <h1 class="page-title">项目管理</h1>
        <p class="page-desc">管理前台展示的全部作品。支持搜索、筛选、排序、批量删除与详情图维护。</p>
      </div>
      <div class="page-actions">
        <button v-if="selected.length" class="el-button el-button--danger el-button--small" @click="removeSelected">
          <Trash2 :size="14" /> 删除选中 ({{ selected.length }})
        </button>
        <button class="el-button el-button--primary el-button--small" @click="openCreate">
          <Plus :size="15" /> 新建项目
        </button>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head toolbar">
        <div class="toolbar-left">
          <div class="search-box">
            <Search :size="15" />
            <input v-model="keyword" placeholder="搜索项目、机构、角色或标签…" @input="page = 1" />
            <button v-if="keyword" aria-label="清空搜索" @click="keyword = ''"><X :size="13" /></button>
          </div>
        </div>
        <div class="toolbar-right">
          <el-select v-model="yearFilter" placeholder="全部年份" clearable style="width: 130px" @change="page = 1">
            <el-option v-for="year in years" :key="year" :label="year" :value="year" />
          </el-select>
          <span class="chip mono">{{ filtered.length }} / {{ works.length }} 项</span>
        </div>
      </div>

      <div class="table-wrap">
        <el-table
          :data="paged"
          row-key="id"
          v-loading="store.state.loading"
          @selection-change="onSelectionChange"
          style="width: 100%"
        >
          <el-table-column type="selection" width="46" />
          <el-table-column label="封面" width="82">
            <template #default="{ row }">
              <el-image
                :src="row.img"
                :preview-src-list="[row.img, ...(row.gallery || [])]"
                fit="cover"
                class="thumb"
                preview-teleported
              />
            </template>
          </el-table-column>
          <el-table-column label="项目信息" min-width="240">
            <template #default="{ row }">
              <div class="cell-title truncate">{{ row.title }}</div>
              <div class="cell-sub truncate">{{ row.org || '—' }} · {{ row.role || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="标签" min-width="200">
            <template #default="{ row }">
              <div class="chip-list">
                <span v-for="tag in row.tags.slice(0, 3)" :key="tag" class="chip">{{ tag }}</span>
                <span v-if="row.tags.length > 3" class="chip">+{{ row.tags.length - 3 }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="年份" width="92">
            <template #default="{ row }"><span class="mono muted">{{ row.year }}</span></template>
          </el-table-column>
          <el-table-column label="详情图" width="82" align="center">
            <template #default="{ row }"><span class="mono faint">{{ (row.gallery || []).length }}</span></template>
          </el-table-column>
          <el-table-column label="展示" width="86" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.visible !== false"
                size="small"
                :title="row.visible === false ? '点击恢复展示' : '点击隐藏'"
                @change="toggleVisible(row)"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" align="right">
            <template #default="{ row }">
              <div class="row-actions">
                <button class="mini" title="上移" @click="move(row, -1)"><ArrowUp :size="14" /></button>
                <button class="mini" title="下移" @click="move(row, 1)"><ArrowDown :size="14" /></button>
                <button class="mini" title="编辑" @click="openEdit(row)"><Pencil :size="14" /></button>
                <button class="mini danger" title="删除" @click="removeOne(row)"><Trash2 :size="14" /></button>
              </div>
            </template>
          </el-table-column>
          <template #empty>
            <div class="empty"><FolderKanban :size="28" /><span>没有匹配的项目</span></div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span class="faint">共 {{ filtered.length }} 条记录</span>
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="filtered.length"
          layout="prev, pager, next"
          background
        />
      </div>
    </section>

    <el-drawer v-model="drawer" :title="editingId === null ? '新建项目' : '编辑项目'" size="min(580px, 100%)" destroy-on-close>
      <div class="field-grid">
        <div class="field-full">
          <label class="field-label">项目名称 *</label>
          <el-input v-model="draft.title" placeholder="例如：能源全过程精细决策分析应用" />
        </div>
        <div class="field-full">
          <div class="switch-row">
            <el-switch v-model="draft.visible" />
            <span>在前台展示此项目</span>
            <small class="faint">仅开启后才会出现在首页轮播、栏目页、年度作品集、详情页及相关项目；关闭则前台完全不展示</small>
          </div>
        </div>
        <div>
          <label class="field-label">年份 *</label>
          <el-select v-model="draft.year" filterable allow-create default-first-option placeholder="选择或输入年份" class="full-width">
            <el-option v-for="year in yearOptions" :key="year" :label="year" :value="year" />
          </el-select>
          <div class="field-hint">项目会自动归纳到对应年份的年度作品集</div>
        </div>
        <div>
          <label class="field-label">角色</label>
          <el-select
            v-model="roleSelected"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="选择或输入角色"
            class="full-width"
          >
            <el-option v-for="role in roleOptions" :key="role" :label="role" :value="role" />
          </el-select>
        </div>
        <div class="field-full">
          <label class="field-label">所属机构 / 客户</label>
          <el-select v-model="draft.org" filterable allow-create default-first-option placeholder="选择或输入机构 / 客户" class="full-width">
            <el-option v-for="org in orgOptions" :key="org" :label="org" :value="org" />
          </el-select>
        </div>
        <div class="field-full">
          <label class="field-label">项目链接 <span class="optional">选填</span></label>
          <el-input v-model="draft.link" placeholder="https://example.com 或 #/works/category-id">
            <template #prefix><Link2 :size="14" /></template>
          </el-input>
          <div class="field-hint">填写后，前台项目详情将显示「访问项目」按钮，可跳转到外部网站或站内栏目。</div>
        </div>
        <div class="field-full">
          <ImageField v-model="draft.img" label="项目封面 *" hint="仅作为入口封面使用；可直接上传新图片，或从素材库中选择已有资源。详情页正文只展示下方上传的详情图。" />
        </div>
        <div class="field-full">
          <MultiImageField
            v-model="galleryPaths"
            label="详情图（详情页正文）"
            hint="详情页正文只展示这里上传的图片，不重复展示入口封面；支持一次选择多张图片批量上传，可拖拽调整顺序。"
            :max="20"
          />
        </div>
        <div class="field-full">
          <label class="field-label">标签</label>
          <el-select v-model="draft.tags" multiple filterable allow-create default-first-option placeholder="输入后回车创建标签" style="width: 100%">
            <el-option v-for="tag in ['电网', '国企', 'B端', '移动端', '数据可视化', '小程序']" :key="tag" :label="tag" :value="tag" />
          </el-select>
        </div>
        <div class="field-full">
          <label class="field-label">项目描述</label>
          <el-input v-model="draft.desc" type="textarea" :rows="5" placeholder="描述项目背景、目标与设计成果…" />
        </div>
        <div class="field-full story-section-title">
          <span>案例故事 · 判断链</span>
          <span class="optional">全部选填</span>
          <span class="story-toggle">
            <el-switch v-model="draft.storyVisible" size="small" />
            <span>在前台展示此内容模块</span>
          </span>
          <small class="story-hint">关闭后项目详情页不显示本模块，内容仍保留便于后续开启；全文控制在 400 字内</small>
        </div>
        <div class="field-full">
          <label class="field-label">业务背景 <span class="optional">选填 · 客户原来怎么做、卡在哪</span></label>
          <el-input v-model="draft.context" type="textarea" :rows="2" placeholder="客户原先靠什么方式做事，问题出在哪里…" />
        </div>
        <div class="field-full">
          <label class="field-label">关键难点 <span class="optional">选填 · 1—2 个真实约束</span></label>
          <el-input v-model="draft.challenge" type="textarea" :rows="2" placeholder="真正棘手的点，含约束条件，避免写需求复杂、时间紧这类空话…" />
        </div>
        <div class="field-full">
          <label class="field-label">关键决策 <span class="optional">选填 · 3 条，每条 = 问题 + 做法 + 理由</span></label>
          <el-input v-model="draft.decisions[0]" type="textarea" :rows="2" placeholder="决策一：做了什么判断、为什么…" />
          <el-input v-model="draft.decisions[1]" type="textarea" :rows="2" placeholder="决策二：做了什么判断、为什么…" />
          <el-input v-model="draft.decisions[2]" type="textarea" :rows="2" placeholder="决策三：做了什么判断、为什么…" />
        </div>
        <div class="field-full">
          <label class="field-label">结果与验证 <span class="optional">选填 · 上线范围、验收结论、可量化变化</span></label>
          <el-input v-model="draft.outcome" type="textarea" :rows="2" placeholder="覆盖多大范围、验收结果、有什么可量化的变化…" />
        </div>
        <div class="field-full">
          <label class="field-label">我的角色 <span class="optional">选填 · 我负责哪段、谁配合</span></label>
          <el-input v-model="draft.roleDetail" type="textarea" :rows="2" placeholder="我负责哪一段，与谁协作…" />
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer">
          <button class="el-button el-button--small" @click="drawer = false">取消</button>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="save">
            {{ store.state.saving ? '保存中…' : '保存项目' }}
          </button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.search-box {
  display: flex;
  align-items: center;
  gap: 9px;
  width: min(360px, 60vw);
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--el-fill-color-blank);
  color: var(--faint);
}

.search-box:focus-within {
  border-color: var(--accent);
}

.search-box input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font-size: 12px;
}

.search-box button {
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: var(--faint);
}

.table-wrap {
  overflow-x: auto;
  padding: 4px 12px 0;
}

.switch-row {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--panel-2);
  font-size: 12px;
}
.switch-row > span {
  padding-top: 1px;
}
.switch-row .faint {
  flex: 1 1 100%;
  margin-left: 34px;
  font-size: 11px;
  line-height: 1.5;
}

.cell-title {
  font-size: 13px;
  font-weight: 500;
}

.cell-sub {
  margin-top: 3px;
  color: var(--faint);
  font-size: 11px;
}

.row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

.mini {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--line);
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  transition: color 0.15s, border-color 0.15s;
}

.mini:hover {
  border-color: var(--accent-line);
  color: var(--accent);
}

.mini.danger:hover {
  border-color: rgba(255, 100, 112, 0.5);
  color: var(--danger);
}

.table-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px 18px;
  font-size: 11px;
}

:deep(.el-image) {
  border-radius: 7px;
}

.full-width {
  width: 100%;
}
.optional {
  margin-left: 6px;
  color: var(--faint);
  font-size: 10px;
  font-weight: 400;
}
.story-section-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
  padding: 10px 12px;
  border-left: 3px solid var(--accent);
  border-radius: 0 6px 6px 0;
  background: var(--panel-2);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
}
.story-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  font-weight: 400;
}
.story-hint {
  flex: 1 1 100%;
  color: var(--faint);
  font-size: 11px;
  font-weight: 400;
  line-height: 1.5;
}
</style>
