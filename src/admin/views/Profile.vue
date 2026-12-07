<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, X, Database, Tags, Mail, Save } from '@lucide/vue'
import { useContentStore } from '../store'
import type { Stat } from '../api'

const store = useContentStore()
const content = computed(() => store.state.content)

const statsDraft = ref<Stat[]>([])
const tagsDraft = ref<string[]>([])
const newTag = ref('')
const contactDraft = reactive({ phone: '', wechat: '', email: '' })

function resetDrafts() {
  statsDraft.value = JSON.parse(JSON.stringify(content.value?.stats || []))
  tagsDraft.value = [...(content.value?.tags || [])]
  Object.assign(contactDraft, content.value?.contactInfo || { phone: '', wechat: '', email: '' })
}

watch(() => store.state.content, resetDrafts)

async function saveStats() {
  const ok = await store.save('stats', statsDraft.value)
  ok ? ElMessage.success('数据亮点已保存') : ElMessage.error(store.state.error || '保存失败')
}

async function saveTags() {
  const ok = await store.save('tags', tagsDraft.value)
  ok ? ElMessage.success('个性标签已保存') : ElMessage.error(store.state.error || '保存失败')
}

async function saveContact() {
  const ok = await store.save('contactInfo', { ...contactDraft })
  ok ? ElMessage.success('联系方式已保存') : ElMessage.error(store.state.error || '保存失败')
}

function addTag() {
  const value = newTag.value.trim()
  if (!value) return
  if (tagsDraft.value.includes(value)) return ElMessage.warning('标签已存在')
  tagsDraft.value.push(value)
  newTag.value = ''
}

onMounted(async () => {
  await store.load()
  resetDrafts()
})
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <div class="page-eyebrow">站点信息 / Profile</div>
        <h1 class="page-title">个人档案</h1>
        <p class="page-desc">管理关于我板块的数据亮点、个性标签与联系方式。</p>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div><h2 class="panel-title">数据亮点</h2><p class="panel-subtitle">首页关于我区域的三组统计数字</p></div>
        <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveStats">
          <Save :size="14" /> 保存
        </button>
      </div>
      <div class="panel-body">
        <div class="stat-rows">
          <div v-for="(stat, index) in statsDraft" :key="index" class="stat-row">
            <div class="field">
              <label class="field-label">数值</label>
              <el-input v-model.number="stat.num" type="number" />
            </div>
            <div class="field">
              <label class="field-label">单位</label>
              <el-input v-model="stat.unit" placeholder="年+" />
            </div>
            <div class="field grow">
              <label class="field-label">说明</label>
              <el-input v-model="stat.label" placeholder="UI/UX设计经验" />
            </div>
            <button class="remove" title="删除" @click="statsDraft.splice(index, 1)"><X :size="16" /></button>
          </div>
        </div>
        <button class="add-row" @click="statsDraft.push({ num: 0, unit: '', label: '' })">
          <Plus :size="15" /> 添加数据亮点
        </button>
      </div>
    </section>

    <div class="grid grid-2">
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">个性标签</h2><p class="panel-subtitle">关于我区域的身份标签</p></div>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveTags">
            <Save :size="14" /> 保存
          </button>
        </div>
        <div class="panel-body">
          <div class="tags">
            <span v-for="(tag, index) in tagsDraft" :key="tag" class="tag">
              {{ tag }}
              <button :aria-label="`删除 ${tag}`" @click="tagsDraft.splice(index, 1)"><X :size="12" /></button>
            </span>
            <span v-if="!tagsDraft.length" class="faint">暂无标签</span>
          </div>
          <div class="tag-add">
            <el-input v-model="newTag" placeholder="输入新标签" @keydown.enter="addTag" />
            <button class="el-button el-button--small" @click="addTag"><Plus :size="14" /> 添加</button>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">联系方式</h2><p class="panel-subtitle">首页联系板块展示的信息</p></div>
          <button class="el-button el-button--primary el-button--small" :disabled="store.state.saving" @click="saveContact">
            <Save :size="14" /> 保存
          </button>
        </div>
        <div class="panel-body contact">
          <div class="field">
            <label class="field-label"><Mail :size="13" /> 手机号</label>
            <el-input v-model="contactDraft.phone" placeholder="18200000000" />
          </div>
          <div class="field">
            <label class="field-label"><Tags :size="13" /> 微信号</label>
            <el-input v-model="contactDraft.wechat" placeholder="微信号" />
          </div>
          <div class="field">
            <label class="field-label"><Mail :size="13" /> 邮箱</label>
            <el-input v-model="contactDraft.email" placeholder="name@example.com" />
          </div>
          <p class="field-hint">联系二维码属于站点资源，可在「站点资源」页面直接上传替换。</p>
        </div>
      </section>
    </div>

    <div class="panel info">
      <Database :size="16" />
      <span>以上修改分别保存到 <code class="mono">stats</code>、<code class="mono">tags</code>、<code class="mono">contactInfo</code> 数据节点，互不影响。</span>
    </div>
  </div>
</template>

<style scoped>
.stat-rows { display: flex; flex-direction: column; gap: 10px; }
.stat-row { display: flex; align-items: flex-end; gap: 12px; }
.field { width: 160px; flex: none; }
.field.grow { flex: 1; width: auto; }
.field-label { display: flex; align-items: center; gap: 6px; }
.remove { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--muted); }
.remove:hover { border-color: rgba(255, 100, 112, 0.5); color: var(--danger); }
.add-row { display: inline-flex; align-items: center; gap: 7px; margin-top: 16px; padding: 8px 12px; border: 1px dashed var(--line-strong); border-radius: 8px; background: transparent; color: var(--muted); font-size: 12px; }
.add-row:hover { border-color: var(--accent); color: var(--accent); }
.tags { display: flex; flex-wrap: wrap; gap: 8px; min-height: 40px; margin-bottom: 18px; }
.tag { display: inline-flex; align-items: center; gap: 7px; padding: 6px 6px 6px 11px; border: 1px solid var(--accent-line); border-radius: 99px; background: var(--accent-soft); color: var(--accent); font-size: 12px; }
.tag button { display: grid; place-items: center; width: 18px; height: 18px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.08); color: inherit; }
.tag-add { display: flex; gap: 8px; }
.contact { display: flex; flex-direction: column; gap: 14px; }
.contact .field { width: 100%; }
.info { display: flex; align-items: center; gap: 10px; padding: 14px 18px; color: var(--muted); font-size: 12px; }
.info code { color: var(--accent); }
@media (max-width: 720px) {
  .stat-row { flex-wrap: wrap; }
  .field, .field.grow { width: 100%; flex: auto; }
}
</style>
