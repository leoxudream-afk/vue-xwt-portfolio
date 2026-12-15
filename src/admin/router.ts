import { reactive } from 'vue'
import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { auth } from './api'
import {
  LayoutDashboard,
  FolderKanban,
  CalendarRange,
  LayoutGrid,
  AppWindow,
  Sparkles,
  History,
  UserRound,
  Images,
  Image,
  FileText,
  Layers3,
  Settings2,
} from '@lucide/vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'dashboard',
    component: () => import('./views/Dashboard.vue'),
    meta: { title: '概览', eyebrow: 'Overview', icon: LayoutDashboard, group: '工作台' },
  },
  {
    path: '/works',
    name: 'works',
    component: () => import('./views/Works.vue'),
    meta: { title: '项目管理', eyebrow: 'Projects', icon: FolderKanban, group: '内容管理' },
  },
  {
    path: '/collections',
    name: 'collections',
    component: () => import('./views/Collections.vue'),
    meta: { title: '作品集', eyebrow: 'Collections', icon: Layers3, group: '内容管理' },
  },
  {
    path: '/annual',
    name: 'annual',
    component: () => import('./views/Annual.vue'),
    meta: { title: '年度作品集', eyebrow: 'Showcase', icon: CalendarRange, group: '内容管理' },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('./views/Profile.vue'),
    meta: { title: '个人档案', eyebrow: 'Profile', icon: UserRound, group: '站点信息' },
  },
  {
    path: '/resume',
    name: 'resume',
    component: () => import('./views/Resume.vue'),
    meta: { title: '个人简历', eyebrow: 'Resume', icon: FileText, group: '站点信息' },
  },
  {
    path: '/assets',
    name: 'assets',
    component: () => import('./views/Assets.vue'),
    meta: { title: '站点资源', eyebrow: 'Assets', icon: Image, group: '站点信息' },
  },
  {
    path: '/categories',
    name: 'categories',
    component: () => import('./views/Categories.vue'),
    meta: { title: '栏目管理', eyebrow: 'Categories', icon: LayoutGrid, group: '站点信息' },
  },
  {
    path: '/entries',
    name: 'entries',
    component: () => import('./views/Entries.vue'),
    meta: { title: '首页作品入口', eyebrow: 'Entries', icon: AppWindow, group: '站点信息' },
  },
  {
    path: '/strengths',
    name: 'strengths',
    component: () => import('./views/Strengths.vue'),
    meta: { title: '个人优势', eyebrow: 'Strengths', icon: Sparkles, group: '站点信息' },
  },
  {
    path: '/career',
    name: 'career',
    component: () => import('./views/Career.vue'),
    meta: { title: '工作经历', eyebrow: 'Career', icon: History, group: '站点信息' },
  },
  {
    path: '/media',
    name: 'media',
    component: () => import('./views/Media.vue'),
    meta: { title: '媒体资源', eyebrow: 'Media Library', icon: Images, group: '系统' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('./views/Settings.vue'),
    meta: { title: '系统设置', eyebrow: 'Settings', icon: Settings2, group: '系统' },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('./views/Login.vue'),
    meta: { title: '登录', eyebrow: 'Sign In', public: true },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

// 导航结构围绕三大核心：内容管理、站点信息、系统支撑
export const navGroups = [
  { label: '工作台', routes: ['dashboard'] },
  { label: '内容管理', routes: ['works', 'collections', 'annual'] },
  { label: '站点信息', routes: ['profile', 'resume', 'assets', 'categories', 'entries', 'strengths', 'career'] },
  { label: '系统', routes: ['media', 'settings'] },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

export const authState = reactive({ verified: false })

router.beforeEach(async (to) => {
  if (to.meta.public) return true
  if (authState.verified) return true
  try {
    const session = await auth.session()
    if (session.authenticated) {
      authState.verified = true
      return true
    }
  } catch {
    // 服务不可达时交由登录页提示
  }
  return { name: 'login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } }
})

router.afterEach((to) => {
  document.title = `${String(to.meta.title || '控制台')} · XWT Studio Admin`
})

export default router
