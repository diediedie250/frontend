import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode } from '@/api/mockStorage'
import { getMockUsers, updateMockUserStatus } from '@/api/modules/auth'
import { getTeacherProfilesForAdmin, updateTeacherVerifyStatus } from '@/api/modules/teacher'
import { getAllRequirementsForAdmin } from '@/api/modules/student'
import { listAllAppointmentsForAdmin } from '@/api/modules/appointment'
import { deleteEvaluationForAdmin, listAllEvaluationsForAdmin } from '@/api/modules/evaluation'
import { listAllFeedbacksForAdmin, replyFeedbackForAdmin } from '@/api/modules/feedback'
import { getTeacherWalletSnapshotForAdmin, reviewMockWithdraw } from '@/api/modules/wallet'

export async function listAdminUsersApi(params) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_USERS, { params })
  }
  let list = getMockUsers()
  if (params?.role) {
    list = list.filter((item) => item.role === params.role)
  }
  if (params?.status) {
    list = list.filter((item) => item.status === params.status)
  }
  return list
}

export async function updateAdminUserStatusApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.ADMIN_USER_STATUS, payload)
  }
  updateMockUserStatus(payload.userId, payload.status)
  return { success: true }
}

export async function listTeacherVerifyApi() {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_VERIFY_LIST)
  }
  return getTeacherProfilesForAdmin()
}

export async function handleTeacherVerifyApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.ADMIN_VERIFY_HANDLE, payload)
  }
  updateTeacherVerifyStatus(payload.userId, payload.verifyStatus, payload.rejectReason)
  return { success: true }
}

export async function listAdminRequirementsApi() {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_REQUIREMENTS)
  }
  return getAllRequirementsForAdmin()
}

export async function listAdminAppointmentsApi() {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_APPOINTMENTS)
  }
  return listAllAppointmentsForAdmin()
}

export async function listAdminReviewsApi() {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_REVIEWS)
  }
  return listAllEvaluationsForAdmin()
}

export async function deleteAdminReviewApi(id) {
  if (!isMockMode()) {
    return http.post(`${ENDPOINTS.ADMIN_REVIEWS}/${id}/delete`)
  }
  deleteEvaluationForAdmin(id)
  return { success: true }
}

export async function listAdminFeedbacksApi() {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_FEEDBACKS)
  }
  return listAllFeedbacksForAdmin()
}

export async function replyAdminFeedbackApi(payload) {
  if (!isMockMode()) {
    return http.post(`${ENDPOINTS.ADMIN_FEEDBACKS}/${payload.id}/reply`, payload)
  }
  replyFeedbackForAdmin(payload.id, payload.adminReply)
  return { success: true }
}

export async function getAdminStatsApi() {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_STATS)
  }

  const users = getMockUsers()
  const teachers = getTeacherProfilesForAdmin()
  const appointments = listAllAppointmentsForAdmin()
  const evaluations = listAllEvaluationsForAdmin()

  return {
    totalUsers: users.length,
    certifiedTeachers: teachers.filter((item) => item.verifyStatus === 'approved').length,
    completedAppointments: appointments.filter((item) => item.status === 'completed').length,
    totalEvaluations: evaluations.length,
    pendingWithdrawals: getTeacherWalletSnapshotForAdmin().filter((item) => item.status === 'pending').length,
  }
}

export async function getAdminRegionStatsApi() {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_STATS_REGIONS)
  }

  const requirements = getAllRequirementsForAdmin()
  const teachers = getTeacherProfilesForAdmin()

  function countByCity(rows) {
    const map = new Map()
    rows.forEach((item) => {
      const city = item.city || '未填写'
      map.set(city, (map.get(city) || 0) + 1)
    })
    return Array.from(map.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
  }

  return {
    requirementCityStats: countByCity(requirements),
    teacherCityStats: countByCity(teachers),
  }
}

export async function listAdminWithdrawsApi(params = {}) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.ADMIN_WITHDRAWS, { params })
  }
  return getTeacherWalletSnapshotForAdmin().filter((item) => !params.status || item.status === params.status)
}

export async function reviewAdminWithdrawApi(payload) {
  if (!isMockMode()) {
    return http.post(`${ENDPOINTS.ADMIN_WITHDRAWS}/${payload.id}/review`, payload)
  }
  return reviewMockWithdraw(payload)
}
