import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode, readList, writeList } from '@/api/mockStorage'
import { getMockUsers } from '@/api/modules/auth'

const PROFILE_KEY = 'mock_teacher_profiles'
const REQUIREMENT_KEY = 'mock_requirements'
const FAVORITE_KEY = 'mock_favorite_tutors'

function computeRegionScore(requirement, profile) {
  if (requirement.district && profile.district && requirement.district === profile.district) return 100
  if (requirement.city && profile.city && requirement.city === profile.city) return 80
  if (requirement.province && profile.province && requirement.province === profile.province) return 60
  return 30
}

function computeMatchScore(requirement, profile) {
  let score = 40
  const reqSubjects = requirement.subjects || []
  const profileSubjects = profile.subjects || []
  const overlapCount = reqSubjects.filter((item) => profileSubjects.includes(item)).length
  score += overlapCount * 15
  if (profile.fee <= requirement.budgetMax) score += 20
  else if (profile.fee <= requirement.budgetMax * 1.15) score += 8
  score += Math.min(Number(profile.experience || 0), 10)
  score += computeRegionScore(requirement, profile) / 10
  return Math.min(100, score)
}

function getTeacherName(userId) {
  const users = getMockUsers()
  const target = users.find((item) => item.id === userId)
  return target?.nickname || target?.account || `老师${userId}`
}

function normalizeRegionText(item) {
  if (item.regionText) return item.regionText
  return [item.province, item.city, item.district].filter(Boolean).join(' / ')
}

export async function getStudentMatchListApi(requirementId, payload = {}) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.STUDENT_MATCH_LIST, { requirementId, ...payload })
  }

  const requirements = readList(REQUIREMENT_KEY, [])
  const requirement = requirements.find((item) => String(item.id) === String(requirementId))
  if (!requirement) return []

  const profiles = readList(PROFILE_KEY, []).filter(
    (item) => item.verifyStatus === 'approved' || item.verifyStatus === 'pending',
  )
  let filteredProfiles = profiles
  if (payload.subject) filteredProfiles = filteredProfiles.filter((item) => (item.subjects || []).includes(payload.subject))
  if (payload.province) filteredProfiles = filteredProfiles.filter((item) => item.province === payload.province)
  if (payload.city) filteredProfiles = filteredProfiles.filter((item) => item.city === payload.city)
  if (payload.district) filteredProfiles = filteredProfiles.filter((item) => item.district === payload.district)
  const rows = filteredProfiles
    .map((profile) => ({
      tutorId: profile.userId,
      tutorName: profile.name || getTeacherName(profile.userId),
      avatar: profile.avatar || '',
      avatarUrl: profile.avatarUrl || (profile.avatar ? `/${profile.avatar}` : ''),
      subjects: profile.subjects || [],
      fee: Number(profile.fee || 0),
      intro: profile.intro || '',
      experience: profile.experience || 0,
      province: profile.province || '',
      city: profile.city || '',
      district: profile.district || '',
      regionText: normalizeRegionText(profile),
      regionScore: computeRegionScore(requirement, profile),
      matchScore: computeMatchScore(requirement, profile),
    }))
    .sort((a, b) => b.matchScore - a.matchScore)

  if (!Array.isArray(payload.ahpComparisons)) {
    return rows
  }

  const candidates = rows.slice(0, 20).map((item, index) => ({
    ...item,
    rank: index + 1,
    recallLayer: 1,
    recallReason: 'hard_strict',
    topsisScore: Number(((100 - index) / 100).toFixed(6)),
    ahpScore: Number((100 - index).toFixed(2)),
    topsisCriteriaValues: {
      price_match: Number((item.matchScore / 100).toFixed(6)),
      college_level: 0.6,
      experience: Number((Math.min(item.experience || 0, 20) / 20).toFixed(6)),
      time_match: 0.5,
      service_rating: Number((Math.min(item.avgScore || 3, 5) / 5).toFixed(6)),
    },
  }))

  return {
    top5: candidates.slice(0, 5),
    candidates,
    ahp: {
      matrix: [],
      weights: {
        price_match: 0.2,
        college_level: 0.2,
        experience: 0.2,
        time_match: 0.2,
        service_rating: 0.2,
      },
      lambdaMax: 5.01,
      CI: 0.0025,
      RI: 1.12,
      CR: 0.0022,
      passed: true,
      sliderValues: payload.ahpComparisons.map((item) => (typeof item === 'object' ? item.value : item)),
    },
    candidateMeta: {
      strictCount: candidates.length,
      expandedCount: 0,
      finalCount: candidates.length,
      steps: [],
    },
  }
}

export async function getTeacherMatchListApi(userId, params = {}) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.TEACHER_MATCH_LIST, { params: { userId, ...params } })
  }

  const profiles = readList(PROFILE_KEY, [])
  const profile = profiles.find((item) => item.userId === userId)
  if (!profile) return []
  let requirements = readList(REQUIREMENT_KEY, [])
  if (params.subject) requirements = requirements.filter((item) => (item.subjects || []).includes(params.subject))
  if (params.province) requirements = requirements.filter((item) => item.province === params.province)
  if (params.city) requirements = requirements.filter((item) => (item.city || '').includes(params.city))
  if (params.district) requirements = requirements.filter((item) => item.district === params.district)

  return requirements
    .map((item) => ({
      requirementId: item.id,
      summary: `${(item.subjects || []).join(' / ')} ${item.grade}`,
      budget: `${item.budgetMin}-${item.budgetMax}`,
      timeText: item.tutoringTime || '',
      province: item.province || '',
      city: item.city || '',
      district: item.district || '',
      regionText: normalizeRegionText(item),
      matchScore: computeMatchScore(item, profile),
      status: item.status,
      description: item.description || '',
    }))
    .sort((a, b) => b.matchScore - a.matchScore)
}

export async function toggleFavoriteTutorApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.MATCH_FAVORITE, payload)
  }
  const list = readList(FAVORITE_KEY, [])
  const existed = list.find((item) => item.userId === payload.userId && item.tutorId === payload.tutorId)
  if (existed) {
    writeList(
      FAVORITE_KEY,
      list.filter((item) => !(item.userId === payload.userId && item.tutorId === payload.tutorId)),
    )
    return { favorited: false }
  }
  list.push(payload)
  writeList(FAVORITE_KEY, list)
  return { favorited: true }
}

export function getFavoriteTutorIds(userId) {
  const list = readList(FAVORITE_KEY, [])
  return list.filter((item) => item.userId === userId).map((item) => item.tutorId)
}
