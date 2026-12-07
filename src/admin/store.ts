import { reactive } from 'vue'
import { api, type ContentData } from './api'

interface State {
  content: ContentData | null
  loading: boolean
  saving: boolean
  lastSaved: string
  error: string
}

const state = reactive<State>({
  content: null,
  loading: false,
  saving: false,
  lastSaved: '',
  error: '',
})

export function useContentStore() {
  async function load(force = false) {
    if (state.content && !force) return state.content
    state.loading = true
    state.error = ''
    try {
      state.content = await api.getContent()
      return state.content
    } catch (error) {
      state.error = error instanceof Error ? error.message : '内容加载失败'
      return null
    } finally {
      state.loading = false
    }
  }

  async function save<K extends keyof ContentData>(section: K, value: ContentData[K]) {
    state.saving = true
    state.error = ''
    try {
      await api.saveSection(section, value)
      if (state.content) (state.content as Record<string, unknown>)[section] = value
      state.lastSaved = new Date().toLocaleTimeString('zh-CN', { hour12: false })
      return true
    } catch (error) {
      state.error = error instanceof Error ? error.message : '保存失败'
      return false
    } finally {
      state.saving = false
    }
  }

  async function reset() {
    const fresh = await api.resetContent()
    await load(true)
    return fresh
  }

  return { state, load, save, reset }
}
