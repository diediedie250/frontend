import http, { apiBaseURL } from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { ROLES } from '@/constants/roles'

const MOCK_USERS_KEY = 'mock_users'

function isMockMode() {
  return apiBaseURL.includes('{{baseURL}}') || import.meta.env.VITE_USE_MOCK === 'true'
}

function ensureMockUsers() {
  const existing = localStorage.getItem(MOCK_USERS_KEY)
  if (existing) {
    return JSON.parse(existing)
  }
  const seed = [
    {
      id: 1,
      account: 'admin@demo.com',
      password: 'admin123',
      role: ROLES.ADMIN,
      nickname: '系统管理员',
      status: 'enabled',
    },
  ]
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(seed))
  return seed
}

function saveMockUsers(users) {
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users))
}

function createMockToken(user) {
  return btoa(`${user.account}:${user.role}:${Date.now()}`)
}

export async function loginApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.AUTH_LOGIN, payload)
  }

  const users = ensureMockUsers()
  const found = users.find(
    (item) => item.account === payload.account && item.password === payload.password && item.role === payload.role,
  )

  if (!found) {
    throw new Error('账号、密码或角色不正确')
  }
  if (found.status === 'disabled') {
    throw new Error('账号已被禁用，请联系管理员')
  }

  return {
    token: createMockToken(found),
    user: {
      id: found.id,
      account: found.account,
      role: found.role,
      nickname: found.nickname || found.account,
    },
  }
}

export async function registerApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.AUTH_REGISTER, payload)
  }

  const users = ensureMockUsers()
  const duplicated = users.some((item) => item.account === payload.account)
  if (duplicated) {
    throw new Error('账号已存在，请更换账号')
  }

  if (payload.role === ROLES.ADMIN) {
    throw new Error('管理员账号仅支持后台创建')
  }

  const newUser = {
    id: Date.now(),
    account: payload.account,
    password: payload.password,
    role: payload.role,
    nickname: payload.account,
    status: 'enabled',
  }
  users.push(newUser)
  saveMockUsers(users)
  return { success: true }
}

export async function logoutApi() {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.AUTH_LOGOUT)
  }
  return { success: true }
}

export function getMockUsers() {
  return ensureMockUsers()
}

export function updateMockUserStatus(userId, status) {
  const users = ensureMockUsers()
  const target = users.find((item) => item.id === userId)
  if (target) {
    target.status = status
    saveMockUsers(users)
  }
}
