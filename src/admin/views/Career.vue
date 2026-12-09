<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, History } from '@lucide/vue'
import { useContentStore } from '../store'
import type { Career } from '../api'

const store = useContentStore()
const careers = computed<Career[]>(() => store.state.content?.careerList || [])

const drawer = ref(false)
const editingIndex = ref(-1)
const draft = reactive<Career>({ time: '', company: '', role: '', desc: '' })
const roleOptions = computed(() => [...new Set([...careers.value.map((item) => item.role), draft.role].filter(Boolean))])

function openCreate() {
  editingIndex.value = -1
  Object.assign(draft, { time: '', company: '', role: '', desc: '' })
  drawer.value = true
}

function openEdit(item: Career, index: number) {
  editingIndex.value = index
  Object.assign(draft, JSON.parse(JSON.stringify(item)))
  drawer.value = true
}

async function save() {
  if (!draft.company.trim() || !draft.time.trim()) return ElMessage.warning('请填写时间段与公司')
  const record: Career = { ...draft }
  const next = [...careers.value]
  if (editingIndex.value >= 0) next[editingIndex.value] = record
  else next.push(record)
  const ok = await store.save('careerList', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  drawer.value = false
  ElMessage.success('工作经历已保存')
}

async function remove(index: number) {
  try {
    await ElMessageBox.confirm(`删除「${careers.value[index]?.company || '该经历'}」这段经历？`, '删除确认', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消',
    })
  } catch {
    return
  }
  const ok = await store.save('careerList', careers.value.filter((_, i) => i !== index))
  if (ok) ElMessage.success('经历已删除')
  else ElMessage.error(store.state.error || '删除失败')
}

async function move(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= careers.value.length) return
  const next = [...careers.value]
  const current = next[index]
  const swapped = next[target]
  if (!current || !swapped) return
  next[index] = swapped
  next[target] = current
  await store.save('careerList', next)
}

onMounted(() => store.load())
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">站点信息 / Career</div>
        <h1 class="page-title">工作经历</h1>
        <p class="page-desc">维护首页「关于我」板块的职业时间线。</p>
      </div>
      <div class="page-actions">
        <button class="el-button el-button--primary el-button--small" @click="openCreate"><Plus :size="15" /> 新建经历</button>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2 class="panel-title">职业时间线</h2><p class="panel-subtitle">按列表顺序展示，可调整前后位置</p></div>
        <span class="chip mono">{{ careers.length }} 段经历</span>
      </div>
      <div class="panel-body timeline">
        <div v-for="(item, index) in careers" :key="`${item.company}-${index}`" class="entry">
          <div class="rail"><span class="dot" /><span v-if="index < careers.length - 1" class="line" /></div>
          <div class="entry-body">
            <div class="entry-top">
              <div>
                <span class="mono period">{{ item.time }}</span>
                <h3 class="company">{{ item.company }}</h3>
                <span class="chip chip-accent">{{ item.role }}</span>
              </div>
              <div class="row-actions">
                <button class="mini" title="上移" @click="move(index, -1)"><ArrowUp :size="14" /></button>
                <button class="mini" title="下移" @click="move(index, 1)"><ArrowDown :size="14" /></button>
                <button class="mini" title="编辑" @click="openEdit(item, index)"><Pencil :size="14" /></button>
                <button class="mini danger" title="删除" @click="remove(index)"><Trash2 :size="14" /></button>
              </div>
            </div>
            <p class="desc">{{ item.desc }}</p>
          </div>
        </div>
        <div v-if="!careers.length" class="empty"><History :size="28" /><span>暂无工作经历</span></div>
      </div>
    </section>

    <el-drawer v-model="drawer" :title="editingIndex >= 0 ? '编辑经历' : '新建经历'" size="min(520px, 100%)" destroy-on-close>
      <div class="field-grid">
        <div class="field-full">
          <label class="field-label">时间段 *</label>
          <el-input v-model="draft.time" placeholder="2022.09 - 至今" />
        </div>
        <div class="field-full">
          <label class="field-label">公司 / 机构 *</label>
          <el-input v-model="draft.company" placeholder="昆明维尔空间科技有限公司" />
        </div>
        <div class="field-full">
          <label class="field-label">职位</label>
          <el-select v-model="draft.role" filterable allow-create default-first-option placeholder="选择或输入职位" class="full-width">
            <el-option v-for="role in roleOptions" :key="role" :label="role" :value="role" />
          </el-select>
        </div>
        <div class="field-full">
          <label class="field-label">工作内容</label>
          <el-input v-model="draft.desc" type="textarea" :rows="5" />
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer">
          <button class="el-button el-button--small" @click="drawer = false">取消</button>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="save">保存经历</button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.timeline { padding-top: 6px; }
.entry { display: flex; gap: 16px; }
.rail { position: relative; display: flex; width: 12px; flex: none; flex-direction: column; align-items: center; padding-top: 6px; }
.dot { width: 9px; height: 9px; flex: none; border: 2px solid var(--accent); border-radius: 50%; background: var(--bg); box-shadow: 0 0 0 3px var(--accent-soft); }
.line { width: 1px; flex: 1; margin-top: 6px; background: var(--line-strong); }
.entry-body { flex: 1; padding: 0 0 26px; }
.entry-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.period { color: var(--accent); font-size: 11px; }
.company { margin: 6px 0 8px; font-size: 15px; font-weight: 600; }
.desc { max-width: 820px; margin: 12px 0 0; color: var(--muted); font-size: 12px; line-height: 1.75; }
.row-actions { display: flex; gap: 5px; }
.mini { display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--muted); }
.mini:hover { border-color: var(--accent-line); color: var(--accent); }
.mini.danger:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }
.full-width { width: 100%; }
</style>
