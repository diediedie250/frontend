import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode, readList, writeList } from '@/api/mockStorage'

const PROFILE_KEY = 'mock_teacher_profiles'
const EVALUATION_KEY = 'mock_evaluations'

function normalizeRegion(payload, fallback = {}) {
  const teachAreas = Array.isArray(payload.teachAreas) ? payload.teachAreas.filter(Boolean) : []
  const fallbackRegion = [fallback.province, fallback.city, fallback.district].filter(Boolean)
  const defaultRegion = teachAreas.length ? ['贵州省', '贵阳市', teachAreas[0]] : []
  const explicitRegion = Array.isArray(payload.region) ? payload.region.filter(Boolean) : []
  const directRegion = [payload.province, payload.city, payload.district].filter(Boolean)
  const region = explicitRegion.length
    ? explicitRegion
    : directRegion.length
      ? directRegion
      : defaultRegion.length
        ? defaultRegion
        : fallbackRegion
  return {
    province: region[0] || payload.province || fallback.province || defaultRegion[0] || '',
    city: region[1] || payload.city || fallback.city || defaultRegion[1] || '',
    district: region[2] || payload.district || fallback.district || defaultRegion[2] || '',
    region,
    regionText: region.join(' / '),
  }
}

export async function getTeacherProfileApi(userId) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.TEACHER_PROFILE_GET, { params: { userId } })
  }
  const list = readList(PROFILE_KEY, [])
  return list.find((item) => item.userId === userId) || null
}

export async function saveTeacherProfileDraftApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.TEACHER_PROFILE_SAVE, payload)
  }
  const list = readList(PROFILE_KEY, [])
  const index = list.findIndex((item) => item.userId === payload.userId)
  const nextData = {
    ...payload,
    ...normalizeRegion(payload, index >= 0 ? list[index] : {}),
    verifyStatus: payload.verifyStatus || 'draft',
    updatedAt: new Date().toISOString(),
  }
  if (index >= 0) list[index] = { ...list[index], ...nextData }
  else list.push(nextData)
  writeList(PROFILE_KEY, list)
  return { success: true }
}

export async function submitTeacherVerifyApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.TEACHER_PROFILE_SUBMIT_VERIFY, payload)
  }
  const list = readList(PROFILE_KEY, [])
  const index = list.findIndex((item) => item.userId === payload.userId)
  if (index === -1) throw new Error('请先保存老师资料草稿')
  list[index] = {
    ...list[index],
    verifyStatus: 'pending',
    rejectReason: '',
    submittedAt: new Date().toISOString(),
  }
  writeList(PROFILE_KEY, list)
  return { success: true }
}

export function getTeacherProfilesForAdmin() {
  return readList(PROFILE_KEY, [])
}

export function updateTeacherVerifyStatus(userId, verifyStatus, rejectReason = '') {
  const list = readList(PROFILE_KEY, [])
  const index = list.findIndex((item) => item.userId === userId)
  if (index >= 0) {
    list[index].verifyStatus = verifyStatus
    list[index].rejectReason = rejectReason
    list[index].verifiedAt = new Date().toISOString()
    writeList(PROFILE_KEY, list)
  }
}

export async function listStudentTeacherCardsApi(params = {}) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.STUDENT_TEACHERS, { params })
  }

  const evaluations = readList(EVALUATION_KEY, [])
  let list = readList(PROFILE_KEY, []).filter((item) => item.verifyStatus === 'approved')
  if (params.subject) {
    list = list.filter((item) => (item.subjects || []).includes(params.subject))
  }
  if (params.province) {
    list = list.filter((item) => item.province === params.province)
  }
  if (params.city) {
    list = list.filter((item) => item.city === params.city)
  }
  if (params.district) {
    list = list.filter((item) => item.district === params.district)
  }

  return list.map((item) => {
    const own = evaluations.filter((row) => row.teacherId === item.userId)
    const avgScore = own.length ? own.reduce((sum, row) => sum + Number(row.score || 0), 0) / own.length : 0
    return {
      teacherId: item.userId,
      name: item.name || `老师${item.userId}`,
      avatar: item.avatar || '',
      avatarUrl: item.avatarUrl || (item.avatar ? `/${item.avatar}` : ''),
      subjects: item.subjects || [],
      fee: Number(item.fee || 0),
      intro: item.intro || '',
      experience: Number(item.experience || 0),
      province: item.province || '',
      city: item.city || '',
      district: item.district || '',
      regionText: item.regionText || [item.province, item.city, item.district].filter(Boolean).join(' / '),
      avgScore: Number(avgScore.toFixed(1)),
      evaluationCount: own.length,
      highlights: own.slice(0, 3).map((row) => ({
        score: row.score,
        comment: row.comment,
        tags: row.tags || [],
        createdAt: row.createdAt,
      })),
    }
  })
}
