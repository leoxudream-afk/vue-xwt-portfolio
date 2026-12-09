<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Pencil, Trash2, Sparkles } from '@lucide/vue'
import { useContentStore } from '../store'
import ImageField from '../components/ImageField.vue'
import type { Strength } from '../api'

const store = useContentStore()
const strengths = computed<Strength[]>(() => store.state.content?.strengths || [])

const drawer = ref(false)
const editingId = ref('')
const detailsText = ref('')
const draft = reactive<Strength>({ id: '', tag: '', title: '', details: [], img: '', wide: false })
const tagOptions = computed(() => [...new Set([...strengths.value.map((item) => item.tag), draft.tag].filter(Boolean))])

function nextId() {
  const max = strengths.value.reduce((acc, item) => {
    const num = Number.parseInt(item.id, 10)
    return Number.isNaN(num) ? acc : Math.max(acc, num)
  }, 0)
  return String(max + 1).padStart(2, '0')
}

function openCreate() {
  editingId.value = ''
  Object.assign(draft, {
    id: nextId(),
    tag: 'CORE', title: '', details: [], img: '/icons/', wide: false,
  })
  detailsText.value = ''
  drawer.value = true
}

function openEdit(item: Strength) {
  editingId.value = item.id
  Object.assign(draft, JSON.parse(JSON.stringify(item)))
  detailsText.value = item.details.join('\n')
  drawer.value = true
}

async function save() {
  if (!draft.title.trim()) return ElMessage.warning('请填写优势标题')
  const record: Strength = {
    ...JSON.parse(JSON.stringify(draft)),
    details: detailsText.value.split('\n').map((item) => item.trim()).filter(Boolean),
  }
  const next = [...strengths.value]
  const index = next.findIndex((item) => item.id === editingId.value)
  if (index >= 0) next[index] = record
  else next.push(record)
  const ok = await store.save('strengths', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  drawer.value = false
  ElMessage.success('优势卡片已保存')
}

async function remove(item: Strength) {
  try {
    await ElMessageBox.confirm(`删除优势「${item.title}」？`, '删除确认', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  const ok = await store.save('strengths', strengths.value.filter((entry) => entry.id !== item.id))
  if (ok) ElMessage.success('优势已删除')
  else ElMessage.error(store.state.error || '删除失败')
}

onMounted(() => store.load())
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">站点信息 / Strengths</div>
        <h1 class="page-title">个人优势</h1>
        <p class="page-desc">管理首页「个人优势」板块的卡片内容与展示宽度。</p>
      </div>
      <div class="page-actions">
        <button class="el-button el-button--primary el-button--small" @click="openCreate"><Plus :size="15" /> 新建优势</button>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2 class="panel-title">优势卡片</h2><p class="panel-subtitle">共 {{ strengths.length }} 张卡片</p></div>
      </div>
      <div class="table-wrap">
        <el-table :data="strengths" row-key="id" v-loading="store.state.loading" style="width: 100%">
          <el-table-column label="编号" width="76">
            <template #default="{ row }"><span class="mono accent">{{ row.id }}</span></template>
          </el-table-column>
          <el-table-column label="图标" width="78">
            <template #default="{ row }"><img class="icon" :src="row.img" :alt="row.title" /></template>
          </el-table-column>
          <el-table-column label="标题" min-width="220">
            <template #default="{ row }"><span class="cell-title">{{ row.title }}</span></template>
          </el-table-column>
          <el-table-column label="标签" width="110">
            <template #default="{ row }"><span class="chip mono">{{ row.tag }}</span></template>
          </el-table-column>
          <el-table-column label="要点" min-width="260">
            <template #default="{ row }">
              <div class="chip-list"><span v-for="detail in row.details" :key="detail" class="chip">{{ detail }}</span></div>
            </template>
          </el-table-column>
          <el-table-column label="宽卡" width="70" align="center">
            <template #default="{ row }"><span class="mono" :class="row.wide ? 'accent' : 'faint'">{{ row.wide ? '是' : '否' }}</span></template>
          </el-table-column>
          <el-table-column label="操作" width="110" align="right">
            <template #default="{ row }">
              <div class="row-actions">
                <button class="mini" title="编辑" @click="openEdit(row)"><Pencil :size="14" /></button>
                <button class="mini danger" title="删除" @click="remove(row)"><Trash2 :size="14" /></button>
              </div>
            </template>
          </el-table-column>
          <template #empty><div class="empty"><Sparkles :size="28" /><span>暂无优势卡片</span></div></template>
        </el-table>
      </div>
    </section>

    <el-drawer v-model="drawer" :title="editingId ? '编辑优势卡片' : '新建优势卡片'" size="min(520px, 100%)" destroy-on-close>
      <div class="field-grid">
        <div>
          <label class="field-label">编号</label>
          <el-input v-model="draft.id" placeholder="01" />
        </div>
        <div>
          <label class="field-label">标签</label>
          <el-select v-model="draft.tag" filterable allow-create default-first-option placeholder="选择标签" class="full-width">
            <el-option v-for="tag in tagOptions" :key="tag" :label="tag" :value="tag" />
          </el-select>
        </div>
        <div class="field-full">
          <label class="field-label">标题 *</label>
          <el-input v-model="draft.title" placeholder="B端后台系统产品UI设计" />
        </div>
        <div class="field-full">
          <ImageField v-model="draft.img" label="优势图标" />
        </div>
        <div class="field-full">
          <label class="field-label">要点列表</label>
          <el-input v-model="detailsText" type="textarea" :rows="4" placeholder="每行一个要点" />
        </div>
        <div class="field-full">
          <label class="field-label">展示方式</label>
          <div class="switch-row">
            <el-switch v-model="draft.wide" />
            <span>使用宽卡片（占据更多网格列）</span>
          </div>
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer">
          <button class="el-button el-button--small" @click="drawer = false">取消</button>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="save">保存卡片</button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.table-wrap { overflow-x: auto; padding: 4px 12px 0; }
.icon { width: 42px; height: 42px; object-fit: contain; border: 1px solid var(--line); border-radius: 8px; background: var(--panel-2); }
.cell-title { font-size: 13px; font-weight: 500; }
.row-actions { display: flex; justify-content: flex-end; gap: 5px; }
.mini { display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); }
.mini:hover { border-color: var(--accent-line); color: var(--accent); }
.mini.danger:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }
.switch-row { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 12px; }
.full-width { width: 100%; }
</style>
