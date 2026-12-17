<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, EyeOff, LockKeyhole, ArrowRight, ShieldCheck, ExternalLink, LoaderCircle } from '@lucide/vue'
import { auth } from '../api'
import { authState } from '../router'

const route = useRoute()
const router = useRouter()

const password = ref('')
const remember = ref(false)
const visible = ref(false)
const loading = ref(false)
const error = ref('')
const isDefault = ref(false)
const loginBackground = ref('')
const isVideo = computed(() => /\.(mp4|webm|mov)$/i.test(loginBackground.value))

onMounted(async () => {
  try {
    const status = await auth.status()
    isDefault.value = status.isDefault
    loginBackground.value = status.loginBackground || ''
  } catch {
    error.value = '无法连接到内容服务，请确认开发服务器正在运行'
  }
})

async function submit() {
  if (loading.value) return
  if (!password.value) {
    error.value = '请输入密码'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await auth.login(password.value, remember.value)
    authState.verified = true
    const redirect = route.query.redirect
    router.push(typeof redirect === 'string' ? redirect : '/')
  } catch (err) {
    error.value = err instanceof Error ? err.message : '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <video
      v-if="loginBackground && isVideo"
      class="login-photo login-video"
      :src="loginBackground"
      autoplay
      muted
      loop
      playsinline
    />
    <div
      v-else-if="loginBackground"
      class="login-photo"
      :style="{ backgroundImage: `url(${loginBackground})` }"
    ></div>
    <div class="backdrop" />
    <div class="login-shell">
      <div class="brand">
        <img class="brand-logo" src="/images/admin/logo-source.svg" alt="XWT Studio" />
        <span class="brand-name">PORTFOLIO ADMIN CONSOLE</span>
      </div>

      <form class="card" @submit.prevent="submit">
        <div class="card-head">
          <span class="eyebrow mono">CONTENT CONSOLE</span>
          <h1>欢迎回来</h1>
          <p>请输入管理密码以访问内容控制台</p>
        </div>

        <div class="input-group">
          <label for="password">管理密码</label>
          <div class="input-wrap" :class="{ invalid: error }">
            <LockKeyhole :size="17" />
            <input
              id="password"
              v-model="password"
              :type="visible ? 'text' : 'password'"
              placeholder="请输入密码"
              autocomplete="current-password"
              @input="error = ''"
            />
            <button type="button" :aria-label="visible ? '隐藏密码' : '显示密码'" @click="visible = !visible">
              <component :is="visible ? EyeOff : Eye" :size="17" />
            </button>
          </div>
          <p v-if="error" class="error">{{ error }}</p>
        </div>

        <label class="remember">
          <input v-model="remember" type="checkbox" />
          <span class="box"><ShieldCheck :size="12" /></span>
          记住登录状态（30 天）
        </label>

        <button class="submit" type="submit" :disabled="loading">
          <LoaderCircle v-if="loading" :size="17" class="spin" />
          <template v-else>进入控制台 <ArrowRight :size="16" /></template>
        </button>

        <div v-if="isDefault" class="notice">
          检测到您仍在使用初始密码，登录后请前往「系统设置」修改以保障安全。
        </div>
      </form>

      <a class="back-site" href="/index.html" target="_blank" rel="noopener">
        返回作品集站点 <ExternalLink :size="13" />
      </a>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 100vh;
  overflow: hidden;
  padding: 24px;
  background: #05090c;
}

.login-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  filter: saturate(0.8) brightness(0.55);
  transform: scale(1.04);
}
.login-video {
  object-fit: cover;
}
.backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 50% -10%, rgba(200, 179, 141, 0.12), transparent 55%),
    radial-gradient(ellipse at 80% 100%, rgba(0, 120, 140, 0.14), transparent 50%),
    linear-gradient(180deg, rgba(5, 9, 12, 0.85), rgba(3, 6, 8, 0.95));
}

.backdrop::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
  background-size: 56px 56px;
  mask-image: radial-gradient(ellipse at center, #000 20%, transparent 75%);
}

.login-shell {
  position: relative;
  z-index: 1;
  width: min(420px, 100%);
}

.brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 11px;
  margin-bottom: 26px;
}

.brand-logo {
  width: 76px;
  height: auto;
  filter: brightness(0) saturate(100%) invert(87%) sepia(82%) saturate(2122%) hue-rotate(9deg) brightness(106%) contrast(103%) drop-shadow(0 0 12px rgba(200, 179, 141, 0.3));
}

.brand-name {
  color: var(--muted);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.card {
  padding: 34px 32px 30px;
  border: 1px solid var(--line-strong);
  border-radius: 18px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.04), transparent 45%), var(--panel);
  box-shadow: 0 32px 80px rgba(0, 0, 0, 0.55);
}

.card-head {
  margin-bottom: 28px;
  text-align: center;
}

.eyebrow {
  color: var(--accent);
  font-size: 10px;
  letter-spacing: 0.2em;
}

.card-head h1 {
  margin: 12px 0 8px;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.03em;
}

.card-head p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.input-group label {
  display: block;
  margin-bottom: 9px;
  color: var(--muted);
  font-size: 12px;
}

.input-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 46px;
  padding: 0 13px;
  border: 1px solid var(--line-strong);
  border-radius: 10px;
  background: var(--el-fill-color-blank);
  color: var(--faint);
  transition: border-color 0.18s, box-shadow 0.18s;
}

.input-wrap:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.input-wrap.invalid {
  border-color: var(--danger);
}

.input-wrap input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font-size: 13px;
}

.input-wrap button {
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: var(--faint);
}

.input-wrap button:hover {
  color: var(--accent);
}

.error {
  margin: 8px 0 0;
  color: var(--danger);
  font-size: 11px;
}

.remember {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 18px 0 22px;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}

.remember input {
  position: absolute;
  opacity: 0;
}

.box {
  display: grid;
  place-items: center;
  width: 17px;
  height: 17px;
  border: 1px solid var(--line-strong);
  border-radius: 5px;
  color: transparent;
}

.remember input:checked + .box {
  border-color: var(--accent);
  background: var(--accent);
  color: #081000;
}

.submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: 100%;
  height: 46px;
  border: 0;
  border-radius: 10px;
  background: var(--accent);
  color: #0a1000;
  font-size: 13px;
  font-weight: 700;
  transition: filter 0.18s;
}

.submit:hover:not(:disabled) {
  filter: brightness(1.08);
}

.submit:disabled {
  opacity: 0.7;
  cursor: wait;
}

.notice {
  margin-top: 20px;
  padding: 12px 14px;
  border: 1px solid var(--accent-line);
  border-radius: 9px;
  background: var(--accent-soft);
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

.notice code {
  color: var(--accent);
}

.back-site {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 22px;
  color: var(--faint);
  font-size: 12px;
}

.back-site:hover {
  color: var(--accent);
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
