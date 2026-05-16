import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { logoutApi, loginApi, registerApi } from '@/api/modules/auth'

const TOKEN_KEY = 'tutor_token'
const USER_KEY = 'tutor_user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const user = ref(null)

  function hydrate() {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) {
      user.value = null
      return
    }
    try {
      user.value = JSON.parse(raw)
    } catch {
      user.value = null
    }
  }

  hydrate()

  const isAuthenticated = computed(() => Boolean(token.value && user.value))
  const role = computed(() => user.value?.role || '')

  function setSession(nextToken, nextUser) {
    token.value = nextToken
    user.value = nextUser
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
  }

  function clearSession() {
    token.value = ''
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  async function login(payload) {
    const res = await loginApi(payload)
    const nextToken = res?.token || ''
    const nextUser = res?.user || {
      id: Date.now(),
      account: payload.account,
      role: payload.role,
      nickname: payload.account,
    }
    setSession(nextToken, nextUser)
    return nextUser
  }

  async function register(payload) {
    return registerApi(payload)
  }

  async function logout() {
    try {
      await logoutApi()
    } finally {
      clearSession()
    }
  }

  return {
    token,
    user,
    role,
    isAuthenticated,
    login,
    register,
    logout,
    hydrate,
  }
})
