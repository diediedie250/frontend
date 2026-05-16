import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode, readList, writeList } from '@/api/mockStorage'

const EVALUATION_KEY = 'mock_evaluations'
const APPOINTMENT_KEY = 'mock_appointments'

export async function createEvaluationApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.EVALUATION_CREATE, payload)
  }

  const appointmentId = Number(payload?.appointmentId)
  const teacherId = Number(payload?.teacherId)
  const studentId = Number(payload?.studentId)
  const appointments = readList(APPOINTMENT_KEY, [])
  const appointment = appointments.find((item) => Number(item.id) === appointmentId)
  if (!appointment) {
    throw new Error('预约不存在')
  }
  if (Number(appointment.studentId) !== studentId) {
    throw new Error('无权限评价该预约')
  }
  if (Number(appointment.teacherId) !== teacherId) {
    throw new Error('老师信息与预约不匹配')
  }
  if (appointment.status !== 'completed') {
    throw new Error('仅已完成授课的预约可评价')
  }
  if (appointment.paymentStatus !== 'paid') {
    throw new Error('仅已支付的预约可评价')
  }

  const list = readList(EVALUATION_KEY, [])
  if (
    list.some(
      (item) => Number(item.appointmentId) === appointmentId && Number(item.studentId) === studentId,
    )
  ) {
    throw new Error('该预约已评价')
  }

  const item = {
    id: Date.now(),
    ...payload,
    createdAt: new Date().toISOString(),
  }
  list.unshift(item)
  writeList(EVALUATION_KEY, list)
  return item
}

export async function listTeacherEvaluationsApi(teacherId) {
  if (!isMockMode()) {
    const res = await http.get(ENDPOINTS.EVALUATION_TEACHER_LIST, { params: { teacherId } })
    return Array.isArray(res) ? res : res?.list || []
  }
  const list = readList(EVALUATION_KEY, [])
  return list
    .filter((item) => item.teacherId === teacherId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export function listAllEvaluationsForAdmin() {
  return readList(EVALUATION_KEY, [])
}

export function deleteEvaluationForAdmin(id) {
  const list = readList(EVALUATION_KEY, [])
  writeList(
    EVALUATION_KEY,
    list.filter((item) => item.id !== id),
  )
}
