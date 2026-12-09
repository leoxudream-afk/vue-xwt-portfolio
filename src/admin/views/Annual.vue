<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowUp, ArrowDown, CalendarRange, Sparkles, Info } from '@lucide/vue'
import { useContentStore } from '../store'
import type { AnnualGroup } from '../api'

const store = useContentStore()
// 年度分组完全由项目年份决定，隐藏没有内容的空分组
const groups = computed<AnnualGroup[]>(() =>
  (store.state.content?.annualShowcase || []).filter((group) => group.items?.length > 0),
)

const totalItems = computed(() => groups.value.reduce((sum, group) => sum + group.items.length, 0))
const manualCount = computed(() =>
  groups.value.reduce((sum, group) => sum + group.items.filter((item) => item.workId === undefined).length, 0),
)

const drawer = ref(false)
const editingYear = ref('')
const draft = reactive({ label: '', note: '' })
const labelOptions = computed(() => {
  const current = draft.label.trim()
  const all = [...groups.value.map((group) => group.label), current]
  return [...new Set(all.filter(Boolean))]
})

function openEdit(group: AnnualGroup) {
  editingYear.value = group.year
  draft.label = group.label || ''
  draft.note = group.note || ''
  drawer.value = true
}

async function saveYear() {
  const next = groups.value.map((group) =>
    group.year === editingYear.value
      ? { ...group, label: draft.label.trim(), note: draft.note.trim() }
      : group,
  )
  const ok = await store.save('annualShowcase', next)
  if (!ok) return ElMessage.error(store.state.error || '保存失败')
  drawer.value = false
  ElMessage.success('年度信息已更新')
}

async function move(index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= groups.value.length) return
  const next = [...groups.value]
  const current = next[index]
  const swapped = next[target]
  if (!current || !swapped) return
  next[index] = swapped
  next[target] = current
  const ok = await store.save('annualShowcase', next)
  if (!ok) ElMessage.error(store.state.error || '排序失败')
}

onMounted(() => store.load())
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">内容管理 / Showcase</div>
        <h1 class="page-title">年度作品集</h1>
        <p class="page-desc">作品按「项目管理」中填写的年份自动归纳到这里。本页只调整年度展示信息与顺序。</p>
      </div>
      <div class="page-actions">
        <span class="chip mono">{{ groups.length }} 个年度 · {{ totalItems }} 项内容</span>
      </div>
    </div>

    <div class="panel notice">
      <Info :size="15" />
      <span>
        内容由项目自动归纳，新增/删除/修改项目年份会实时同步。
        <template v-if="manualCount">另有 {{ manualCount }} 项手工内容已保留。</template>
      </span>
    </div>

    <section v-for="(group, index) in groups" :key="group.year" class="panel group">
      <div class="panel-head">
        <div class="group-heading">
          <div class="year mono">{{ group.year }}</div>
          <div>
            <h2 class="panel-title">{{ group.label || '未命名年度' }}</h2>
            <p class="panel-subtitle">{{ group.note || '暂无说明' }} · {{ group.items.length }} 项内容</p>
          </div>
        </div>
        <div class="page-actions">
          <button class="mini" title="上移" :disabled="index === 0" @click="move(index, -1)"><ArrowUp :size="14" /></button>
          <button class="mini" title="下移" :disabled="index === groups.length - 1" @click="move(index, 1)"><ArrowDown :size="14" /></button>
          <button class="el-button el-button--small" @click="openEdit(group)">调整年度信息</button>
        </div>
      </div>

      <div class="panel-body">
        <div class="item-grid">
          <article v-for="(item, itemIndex) in group.items" :key="`${item.src}-${itemIndex}`" class="item-card">
            <div class="media-wrap">
              <video v-if="item.type === 'video'" :src="item.src" :poster="item.poster" muted class="media" />
              <img v-else :src="item.src" :alt="item.title" class="media" />
              <span class="type-chip">
                <Sparkles v-if="item.workId !== undefined" :size="11" />
                {{ item.workId !== undefined ? '项目归纳' : item.type === 'video' ? '视频' : '图片' }}
              </span>
            </div>
            <div class="item-body">
              <strong class="truncate">{{ item.title }}</strong>
              <p class="item-desc">{{ item.desc }}</p>
              <code class="path truncate mono">{{ item.src }}</code>
            </div>
          </article>
        </div>
        <div v-if="!group.items.length" class="empty">该年度暂无内容</div>
      </div>
    </section>

    <div v-if="!groups.length" class="panel empty">
      <CalendarRange :size="30" />
      <span>暂无年度内容，在「项目管理」中为项目填写年份后会自动归纳到这里</span>
    </div>

    <el-drawer v-model="drawer" title="调整年度信息" size="min(420px, 100%)" destroy-on-close>
      <div class="field-grid">
        <div class="field-full">
          <label class="field-label">年份</label>
          <el-input :model-value="editingYear" disabled />
        </div>
        <div class="field-full">
          <label class="field-label">英文标签</label>
          <el-select v-model="draft.label" filterable allow-create default-first-option placeholder="选择标签" class="full-width">
            <el-option v-for="label in labelOptions" :key="label" :label="label" :value="label" />
          </el-select>
        </div>
        <div class="field-full">
          <label class="field-label">中文说明</label>
          <el-input v-model="draft.note" placeholder="沉淀最密集的一年" />
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer">
          <button class="el-button el-button--small" @click="drawer = false">取消</button>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveYear">保存</button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.notice {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 14px 18px;
  color: var(--muted);
  font-size: 11px;
}
.notice svg { color: var(--accent); flex: none; }
.group-heading { display: flex; align-items: center; gap: 16px; }
.year {
  padding: 8px 12px;
  border: 1px solid var(--accent-line);
  border-radius: 9px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 18px;
  font-weight: 600;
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
}
.mini:hover:not(:disabled) { border-color: var(--accent-line); color: var(--accent); }
.mini:disabled { opacity: 0.35; cursor: not-allowed; }
.item-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.item-card {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--panel-2);
  transition: border-color 0.18s;
}
.item-card:hover { border-color: var(--line-strong); }
.media-wrap { position: relative; aspect-ratio: 16 / 10; overflow: hidden; background: var(--panel-3); }
.media { width: 100%; height: 100%; object-fit: cover; }
.type-chip {
  position: absolute;
  top: 9px;
  left: 9px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 99px;
  background: rgba(3, 8, 12, 0.75);
  color: #fff;
  font-size: 10px;
  backdrop-filter: blur(6px);
}
.item-body { padding: 12px 13px 6px; }
.item-body strong { font-size: 12px; font-weight: 600; }
.item-desc {
  display: -webkit-box;
  overflow: hidden;
  min-height: 32px;
  margin: 5px 0 8px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.path { color: var(--faint); font-size: 10px; }
@media (max-width: 1200px) {
  .item-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 620px) {
  .item-grid { grid-template-columns: minmax(0, 1fr); }
  .group-heading { gap: 10px; }
}
.full-width { width: 100%; }
</style>
