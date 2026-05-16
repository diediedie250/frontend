import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode, readList, writeList } from '@/api/mockStorage'

const REQUIREMENT_KEY = 'mock_requirements'

function applyRegion(payload, fallback = {}) {
  const region = payload.region || [payload.province, payload.city, payload.district].filter(Boolean)
  return {
    province: region[0] || payload.province || fallback.province || '',
    city: region[1] || payload.city || fallback.city || '',
    district: region[2] || payload.district || fallback.district || '',
    region,
    regionText: region.join(' / '),
  }
}

export async function createRequirementApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.STUDENT_REQUIREMENT_CREATE, payload)
  }
  const list = readList(REQUIREMENT_KEY, [])
  const item = {
    id: Date.now(),
    ...payload,
    ...applyRegion(payload),
    status: '待匹配',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  list.unshift(item)
  writeList(REQUIREMENT_KEY, list)
  return item
}

export async function listRequirementsApi(params) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.STUDENT_REQUIREMENT_LIST, { params })
  }
  const list = readList(REQUIREMENT_KEY, [])
  if (!params?.userId) return list
  return list.filter((item) => item.userId === params.userId)
}

export async function updateRequirementApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.STUDENT_REQUIREMENT_UPDATE, payload)
  }
  const list = readList(REQUIREMENT_KEY, [])
  const index = list.findIndex((item) => item.id === payload.id)
  if (index === -1) throw new Error('需求不存在')

  list[index] = {
    ...list[index],
    ...payload,
    ...applyRegion(payload, list[index]),
    updatedAt: new Date().toISOString(),
  }
  writeList(REQUIREMENT_KEY, list)
  return list[index]
}

export async function deleteRequirementApi(id) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.STUDENT_REQUIREMENT_DELETE, { id })
  }
  const list = readList(REQUIREMENT_KEY, [])
  writeList(REQUIREMENT_KEY, list.filter((item) => item.id !== id))
  return { success: true }
}

export function getAllRequirementsForAdmin() {
  return readList(REQUIREMENT_KEY, [])
}

export function updateRequirementStatus(requirementId, status) {
  const list = readList(REQUIREMENT_KEY, [])
  const idx = list.findIndex((item) => item.id === requirementId)
  if (idx >= 0) {
    list[idx].status = status
    list[idx].updatedAt = new Date().toISOString()
    writeList(REQUIREMENT_KEY, list)
  }
}
