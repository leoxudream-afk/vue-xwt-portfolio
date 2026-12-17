<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ExternalLink,
  RotateCw,
  Menu,
  X,
  Check,
  CircleAlert,
  LoaderCircle,
  Command,
  ArrowRight,
  LogOut,
} from '@lucide/vue'
import { navGroups, authState } from './router'
import { useContentStore } from './store'
import { api, auth } from './api'

const route = useRoute()
const router = useRouter()
const { state, load } = useContentStore()

const collapsed = ref(false)
const mobileOpen = ref(false)
const apiOk = ref(false)
const searchOpen = ref(false)
const searchText = ref('')
const searchInput = ref<HTMLInputElement | null>(null)

const routeMeta = computed(() => {
  const map: Record<string, any> = {}
  router.getRoutes().forEach((item) => {
    if (typeof item.name === 'string') map[item.name] = item.meta
  })
  return map
})

const searchResults = computed(() => {
  const query = searchText.value.trim().toLowerCase()
  const names = navGroups.flatMap((group) => group.routes)
  if (!query) return names
  return names.filter((name) => {
    const meta = routeMeta.value[name]
    return `${meta?.title || ''} ${meta?.eyebrow || ''} ${name}`.toLowerCase().includes(query)
  })
})

const activeName = computed(() => String(route.name || 'dashboard'))
const currentMeta = computed(() => routeMeta.value[activeName.value] || {})
const isLogin = computed(() => route.name === 'login')
const brandLogo = computed(
  () => state.content?.siteAssets?.logo || '/images/admin/logo-source.svg',
)
const brandName = computed(() => state.content?.siteAssets?.brandName || 'XWT')
const brandNameImage = computed(() => state.content?.siteAssets?.brandNameImage || '')

function navigate(name: string) {
  router.push({ name })
  searchOpen.value = false
  searchText.value = ''
  mobileOpen.value = false
}

function onKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    searchOpen.value = true
    setTimeout(() => searchInput.value?.focus(), 0)
  }
  if (event.key === 'Escape') {
    searchOpen.value = false
    mobileOpen.value = false
  }
}

async function checkService() {
  await load()
  try {
    await api.health()
    apiOk.value = true
  } catch {
    apiOk.value = false
  }
}

async function logout() {
  try {
    await auth.logout()
  } finally {
    authState.verified = false
    router.push({ name: 'login' })
  }
}

watch([isLogin, () => authState.verified], ([login, verified]) => {
  if (!login && verified) checkService()
}, { immediate: true })

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div v-if="isLogin" class="login-host"><router-view /></div>
  <div v-else class="shell" :class="{ 'is-collapsed': collapsed }">
    <aside class="sidebar" :class="{ 'mobile-open': mobileOpen }">
      <div class="brand">
        <img class="brand-logo" :src="brandLogo" alt="XWT Studio" />
        <div v-if="!collapsed" class="brand-text">
          <img v-if="brandNameImage" :src="brandNameImage" alt="品牌名称" class="admin-brand-name-image" />
          <strong v-else>{{ brandName }}</strong>
          <small>PORTFOLIO ADMIN CONSOLE</small>
        </div>
        <button class="mobile-close" aria-label="关闭菜单" @click="mobileOpen = false">
          <X :size="18" />
        </button>
      </div>

      <nav class="nav">
        <div
          v-for="(group, groupIndex) in navGroups"
          :key="group.label"
          class="nav-group"
          :class="{ 'is-core': group.label === '内容管理' }"
        >
          <div v-if="!collapsed" class="nav-label">
            <span>{{ group.label }}</span>
            <span v-if="group.label === '内容管理'" class="core-tag">核心</span>
            <span v-else class="nav-count mono">{{ String(groupIndex + 1).padStart(2, '0') }}</span>
          </div>
          <button
            v-for="name in group.routes"
            :key="name"
            class="nav-item"
            :class="{ active: activeName === name }"
            :title="routeMeta[name]?.title"
            @click="navigate(name)"
          >
            <component :is="routeMeta[name]?.icon" :size="18" :stroke-width="1.8" />
            <span v-if="!collapsed" class="nav-text">{{ routeMeta[name]?.title }}</span>
            <span v-if="!collapsed && activeName === name" class="nav-dot" />
          </button>
        </div>
      </nav>

      <div class="sidebar-wave"></div>
      <div class="sidebar-foot">
        <div class="status-line">
          <span class="status-dot" :class="{ offline: !apiOk }" />
          <span v-if="!collapsed">{{ apiOk ? '作品集后台系统' : '内容服务未连接' }}</span>
        </div>
        <div v-if="!collapsed" class="version mono">v2.4.6 · LOCAL</div>
      </div>
    </aside>

    <div v-if="mobileOpen" class="scrim" @click="mobileOpen = false" />

    <div class="main">
      <header class="topbar">
        <div class="topbar-left">
          <button class="icon-btn mobile-menu" aria-label="打开菜单" @click="mobileOpen = true">
            <Menu :size="19" />
          </button>
          <button
            class="icon-btn collapse-btn"
            :aria-label="collapsed ? '展开侧栏' : '收起侧栏'"
            @click="collapsed = !collapsed"
          >
            <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" :size="18" />
          </button>
          <div class="breadcrumb">
            <span>工作台</span>
            <ArrowRight :size="13" />
            <span v-if="currentMeta.group">{{ currentMeta.group }}</span>
            <ArrowRight v-if="currentMeta.group" :size="13" />
            <strong>{{ currentMeta.title }}</strong>
          </div>
        </div>

        <div class="topbar-right">
          <button class="search-trigger" @click="searchOpen = true">
            <Search :size="15" />
            <span>搜索页面</span>
            <kbd><Command :size="11" /> K</kbd>
          </button>

          <span class="save-state">
            <LoaderCircle v-if="state.saving" :size="13" class="spin" />
            <CircleAlert v-else-if="state.error" :size="13" style="color: var(--danger)" />
            <Check v-else-if="state.lastSaved" :size="13" />
            <template v-if="state.saving">保存中…</template>
            <template v-else-if="state.error">保存失败</template>
            <template v-else-if="state.lastSaved">已保存 {{ state.lastSaved }}</template>
            <template v-else>就绪</template>
          </span>

          <button class="icon-btn" title="重新加载内容" @click="load(true)">
            <RotateCw :size="17" :class="{ spin: state.loading }" />
          </button>
          <a class="site-link" href="/index.html" target="_blank" rel="noopener">
            查看站点
            <ExternalLink :size="14" />
          </a>
          <div class="avatar" title="管理员">XW</div>
          <button class="icon-btn" title="退出登录" @click="logout"><LogOut :size="17" /></button>
        </div>
      </header>

      <main class="content">
        <div class="content-inner">
          <div v-if="state.loading && !state.content" class="boot">
            <LoaderCircle :size="26" class="spin" />
            <span>正在载入内容数据…</span>
          </div>
          <div v-else-if="state.error && !state.content" class="boot error">
            <CircleAlert :size="26" />
            <span>{{ state.error }}</span>
            <button class="el-button el-button--primary el-button--small" @click="load(true)">重试</button>
          </div>
          <router-view v-else v-slot="{ Component }">
            <transition name="fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </div>
      </main>
    </div>

    <div v-if="searchOpen" class="command-scrim" @click.self="searchOpen = false">
      <div class="command">
        <div class="command-input">
          <Search :size="18" />
          <input
            ref="searchInput"
            v-model="searchText"
            placeholder="搜索并跳转页面…"
            @keydown.enter="searchResults[0] && navigate(searchResults[0])"
          />
          <kbd>ESC</kbd>
        </div>
        <div class="command-list">
          <button
            v-for="name in searchResults"
            :key="name"
            class="command-item"
            @click="navigate(name)"
          >
            <component :is="routeMeta[name]?.icon" :size="17" />
            <span>{{ routeMeta[name]?.title }}</span>
            <small class="mono">{{ routeMeta[name]?.eyebrow }}</small>
          </button>
          <div v-if="!searchResults.length" class="command-empty">没有匹配的页面</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-host {
  height: 100%;
}

.shell {
  display: flex;
  height: 100%;
  background: var(--bg);
}

.sidebar {
  position: relative;
  z-index: 20;
  display: flex;
  flex-direction: column;
  width: 244px;
  flex: none;
  border-right: 1px solid var(--line);
  background:
    radial-gradient(circle at 12% 4%, rgba(200, 179, 141, 0.06), transparent 32%),
    linear-gradient(180deg, #0a1116, #05090c 70%, #030608);
  transition: width 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.sidebar::after {
  content: '';
  position: absolute;
  top: 72px;
  right: -1px;
  width: 1px;
  height: 120px;
  background: linear-gradient(180deg, var(--accent), transparent);
  opacity: 0.7;
  pointer-events: none;
}

.shell.is-collapsed .sidebar {
  width: 76px;
}

.shell.is-collapsed .content::before {
  left: 76px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  height: 72px;
  padding: 0 18px;
  border-bottom: 1px solid var(--line);
}

.brand-logo {
  width: 62px;
  height: auto;
  flex: none;
  filter: brightness(0) saturate(100%) invert(87%) sepia(82%) saturate(2122%) hue-rotate(9deg) brightness(106%) contrast(103%) drop-shadow(0 0 10px rgba(200, 179, 141, 0.28));
}
.is-collapsed .brand { justify-content: center; padding: 0; }
.is-collapsed .brand-logo { width: 46px; }

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  white-space: nowrap;
}

.brand-text strong {
  color: var(--text);
  font-size: 14px;
  font-weight: 750;
  letter-spacing: -0.02em;
  line-height: 1.1;
}
.brand-text small {
  color: var(--faint);
  font-size: 9px;
  letter-spacing: 0.06em;
}
.admin-brand-name-image {
  display: block;
  width: auto;
  height: 20px;
  max-width: 130px;
  object-fit: contain;
}

.mobile-close {
  display: none;
}

.nav {
  flex: 1;
  overflow-y: auto;
  padding: 18px 12px;
}

.nav-group + .nav-group {
  margin-top: 24px;
}

.nav-label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px 10px;
  color: var(--faint);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.16em;
}

.nav-label::before {
  content: '';
  width: 12px;
  height: 1px;
  background: var(--accent);
  opacity: 0.6;
}

.nav-label span:first-child { flex: 1; }
.core-tag {
  padding: 2px 6px;
  border: 1px solid var(--accent-line);
  border-radius: 4px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 8px;
  letter-spacing: 0.08em;
}
.nav-count { color: var(--faint); font-size: 9px; letter-spacing: 0; }
.nav-group.is-core .nav-label::before { width: 18px; opacity: 1; box-shadow: 0 0 6px var(--accent); }

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 42px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  text-align: left;
  transition: color 0.18s, background 0.18s, border-color 0.18s;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.035);
  color: var(--text);
}

.nav-item.active {
  border-color: var(--accent-line);
  background: linear-gradient(90deg, var(--accent-soft), rgba(200, 179, 141, 0.02));
  color: var(--accent);
  box-shadow: inset 2px 0 0 var(--accent), 0 0 20px rgba(200, 179, 141, 0.05);
}

.nav-item.active svg {
  filter: drop-shadow(0 0 6px rgba(200, 179, 141, 0.35));
}

.nav-text {
  flex: 1;
  white-space: nowrap;
}

.nav-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
}

.shell.is-collapsed .nav-item {
  justify-content: center;
  padding: 0;
}

.sidebar-wave {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 64px;
  height: 120px;
  background: url('/images/admin/wave-green-cut.png') center bottom / cover no-repeat;
  opacity: 0.5;
  pointer-events: none;
  z-index: 0;
}

.sidebar-foot {
  position: relative;
  z-index: 1;
  padding: 16px 18px 20px;
  border-top: 1px solid var(--line);
  background: linear-gradient(180deg, transparent, rgba(3, 6, 8, 0.85));
}

.status-line {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}

.status-dot {
  width: 7px;
  height: 7px;
  flex: none;
  border-radius: 50%;
  background: var(--success);
  box-shadow: 0 0 8px var(--success);
}

.status-dot.offline {
  background: var(--danger);
  box-shadow: 0 0 8px var(--danger);
}

.version {
  margin-top: 8px;
  color: var(--faint);
  font-size: 10px;
}

.main {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.main::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  z-index: 10;
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent-line), var(--cyan-soft), transparent);
  pointer-events: none;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 72px;
  flex: none;
  padding: 0 26px;
  border-bottom: 1px solid var(--line);
  background:
    linear-gradient(90deg, rgba(200, 179, 141, 0.025), transparent 30%),
    rgba(5, 8, 11, 0.9);
  backdrop-filter: blur(14px);
}

.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--panel);
  color: var(--muted);
  transition: color 0.18s, border-color 0.18s, background 0.18s;
}

.icon-btn:hover {
  border-color: var(--accent-line);
  color: var(--accent);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 6px;
  color: var(--faint);
  font-size: 12px;
  white-space: nowrap;
}

.breadcrumb strong {
  color: var(--text);
  font-weight: 600;
}

.search-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 190px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--panel);
  color: var(--faint);
  font-size: 12px;
  transition: border-color 0.18s, color 0.18s;
}

.search-trigger:hover {
  border-color: var(--line-strong);
  color: var(--muted);
}

.search-trigger span {
  flex: 1;
  text-align: left;
}

kbd {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 5px;
  border: 1px solid var(--line);
  border-radius: 4px;
  font-family: var(--mono);
  font-size: 10px;
}

.site-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 13px;
  border: 1px solid var(--accent-line);
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  transition: background 0.18s;
}

.site-link:hover {
  background: rgba(200, 179, 141, 0.18);
}

.avatar {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: linear-gradient(145deg, #1d2b34, #0d151b);
  color: var(--accent);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
}

.content {
  position: relative;
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  background:
    radial-gradient(ellipse at 82% -8%, rgba(200, 179, 141, 0.06), transparent 42%),
    radial-gradient(ellipse at 8% 0%, rgba(200, 179, 141, 0.045), transparent 38%);
}

.content::before {
  content: '';
  position: fixed;
  inset: 72px 0 0 244px;
  z-index: 0;
  background-image:
    linear-gradient(rgba(153, 190, 205, 0.022) 1px, transparent 1px),
    linear-gradient(90deg, rgba(153, 190, 205, 0.022) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: linear-gradient(180deg, #000, transparent 65%);
  pointer-events: none;
}

.content-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: none;
  margin: 0;
}

.boot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 60vh;
  color: var(--muted);
  font-size: 13px;
}

.boot.error {
  flex-direction: column;
  color: var(--danger);
}

.scrim {
  position: fixed;
  inset: 0;
  z-index: 15;
  background: rgba(0, 0, 0, 0.6);
}

.command-scrim {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  justify-content: center;
  padding-top: 14vh;
  background: rgba(2, 5, 7, 0.7);
  backdrop-filter: blur(6px);
}

.command {
  width: min(560px, calc(100vw - 32px));
  height: fit-content;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: 14px;
  background: var(--panel);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
}

.command-input {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--line);
  color: var(--accent);
}

.command-input input {
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font-size: 14px;
}

.command-list {
  max-height: 320px;
  overflow-y: auto;
  padding: 8px;
}

.command-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
}

.command-item:hover {
  background: var(--accent-soft);
  color: var(--accent);
}

.command-item span {
  flex: 1;
  text-align: left;
}

.command-item small {
  color: var(--faint);
  font-size: 10px;
}

.command-empty {
  padding: 30px;
  color: var(--faint);
  text-align: center;
}

.mobile-menu {
  display: none;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.fade-leave-to {
  opacity: 0;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1024px) {
  .search-trigger,
  .save-state,
  .collapse-btn {
    display: none;
  }
}

@media (max-width: 860px) {
  .sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    width: 244px;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }

  .sidebar.mobile-open {
    transform: translateX(0);
  }

  .mobile-menu,
  .mobile-close {
    display: grid;
  }

  .mobile-close {
    place-items: center;
    width: 30px;
    height: 30px;
    margin-left: auto;
    border: 0;
    background: transparent;
    color: var(--muted);
  }

  .topbar {
    padding: 0 16px;
  }

  .content {
    padding: 18px 24px;
  }

  .content::before,
  .shell.is-collapsed .content::before {
    left: 0;
  }
}

@media (max-width: 560px) {
  .breadcrumb span,
  .breadcrumb svg,
  .site-link {
    display: none;
  }
}
</style>
