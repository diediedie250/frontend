import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode, readList, writeList } from '@/api/mockStorage'

const FEEDBACK_KEY = 'mock_feedbacks'

export async function createFeedbackApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.FEEDBACK_CREATE, payload)
  }
  const list = readList(FEEDBACK_KEY, [])
  const item = {
    id: Date.now(),
    ...payload,
    screenshotUrls: (payload.screenshots || []).map((item) =>
      item?.startsWith('http') || item?.startsWith('/') ? item : `/${item}`,
    ),
    status: '待处理',
    adminReply: '',
    createdAt: new Date().toISOString(),
  }
  list.unshift(item)
  writeList(FEEDBACK_KEY, list)
  return item
}

export async function listFeedbackApi(params) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.FEEDBACK_LIST, { params })
  }
  const list = readList(FEEDBACK_KEY, [])
  const normalized = list.map((item) => ({
    ...item,
    screenshotUrls: (item.screenshotUrls || item.screenshots || []).map((path) =>
      path?.startsWith('http') || path?.startsWith('/') ? path : `/${path}`,
    ),
  }))
  if (!params?.userId) {
    return normalized
  }
  return normalized.filter((item) => item.userId === params.userId)
}

export function listAllFeedbacksForAdmin() {
  return readList(FEEDBACK_KEY, []).map((item) => ({
    ...item,
    screenshotUrls: (item.screenshotUrls || item.screenshots || []).map((path) =>
      path?.startsWith('http') || path?.startsWith('/') ? path : `/${path}`,
    ),
  }))
}

export function replyFeedbackForAdmin(id, adminReply) {
  const list = readList(FEEDBACK_KEY, [])
  const idx = list.findIndex((item) => item.id === id)
  if (idx >= 0) {
    list[idx].status = '已处理'
    list[idx].adminReply = adminReply
    writeList(FEEDBACK_KEY, list)
  }
}
