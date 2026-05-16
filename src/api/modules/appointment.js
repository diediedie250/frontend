import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode, readList, writeList } from '@/api/mockStorage'
import { updateRequirementStatus } from '@/api/modules/student'
import { settleMockAppointment } from '@/api/modules/wallet'

const APPOINTMENT_KEY = 'mock_appointments'
const SLOT_KEY = 'mock_teacher_slots'
const TEMPLATE_KEY = 'mock_teacher_availability_templates'
const EXCEPTION_KEY = 'mock_teacher_availability_exceptions'
const PROFILE_KEY = 'mock_teacher_profiles'
const REQUIREMENT_KEY = 'mock_requirements'
const LOOKAHEAD_DAYS = 14

const INACTIVE_APPOINTMENT_STATUS = ['cancelled', 'rejected']

function buildSlotText(slotDate, slotHour) {
  return `${slotDate} ${String(slotHour).padStart(2, '0')}:00`
}

function parseDateText(value, fieldName = 'date') {
  const text = String(value || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`${fieldName} 格式应为 YYYY-MM-DD`)
  }
  const parsed = new Date(`${text}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldName} 非法`)
  }
  return parsed
}

function formatDate(dateObj) {
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function addDays(dateObj, days) {
  const next = new Date(dateObj)
  next.setDate(next.getDate() + days)
  return next
}

function weekdayFromDate(dateObj) {
  // Monday=0 ... Sunday=6
  return (dateObj.getDay() + 6) % 7
}

function normalizeSlotDateText(value) {
  return formatDate(parseDateText(value, 'slotDate'))
}

function normalizeSlotHours(payload) {
  const source = Array.isArray(payload?.hours)
    ? payload.hours
    : payload?.slotHour !== undefined
      ? [payload.slotHour]
      : []

  if (!source.length) {
    throw new Error('slotHour/hours 为必填项')
  }

  const result = []
  const seen = new Set()
  source.forEach((raw) => {
    const hour = Number(raw)
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
      throw new Error('slotHour 必须在 0-23 范围内')
    }
    if (!seen.has(hour)) {
      seen.add(hour)
      result.push(hour)
    }
  })
  return result
}

function normalizeHourRange(startRaw, endRaw, fieldPrefix = '') {
  const prefix = fieldPrefix ? `${fieldPrefix}.` : ''
  const startHour = Number(startRaw)
  const endHour = Number(endRaw)
  if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
    throw new Error(`${prefix}startHour 必须在 0-23 范围内`)
  }
  if (!Number.isInteger(endHour) || endHour < 1 || endHour > 24) {
    throw new Error(`${prefix}endHour 必须在 1-24 范围内`)
  }
  if (startHour >= endHour) {
    throw new Error(`${prefix}startHour 必须小于 endHour`)
  }
  return { startHour, endHour }
}

function normalizeAppointmentTime(rawTime) {
  const text = String(rawTime || '').trim()
  const matched = text.match(/^(\d{4}-\d{2}-\d{2})\s(\d{2}):(\d{2})$/)
  if (!matched) {
    throw new Error('预约时间格式应为 YYYY-MM-DD HH:mm')
  }

  const [, slotDate, hourText, minuteText] = matched
  const slotHour = Number(hourText)
  const minute = Number(minuteText)
  if (!Number.isInteger(slotHour) || slotHour < 0 || slotHour > 23 || minute !== 0) {
    throw new Error('预约时间必须为整点（HH:00）')
  }

  return {
    slotDate,
    slotHour,
    slotText: buildSlotText(slotDate, slotHour),
  }
}

function normalizeDuration(rawValue) {
  const duration = Number(rawValue)
  if (!Number.isInteger(duration) || duration <= 0) return 1
  return duration
}

function isWithinLookaheadDays(slotDateText, days = LOOKAHEAD_DAYS) {
  const slotDate = parseDateText(slotDateText, 'slotDate')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const maxDate = addDays(today, Math.max(1, Number(days || 1)) - 1)
  return slotDate >= today && slotDate <= maxDate
}

function inDateRange(slotDateText, startDateText, endDateText) {
  if (startDateText && slotDateText < startDateText) return false
  if (endDateText && slotDateText > endDateText) return false
  return true
}

function normalizeRegion(payload = {}) {
  return {
    province: payload.region?.[0] || payload.province || '',
    city: payload.region?.[1] || payload.city || '',
    district: payload.region?.[2] || payload.district || '',
    regionText: (payload.region || []).join(' / '),
  }
}

function getAppointmentCoveredSlotTexts(appointment) {
  const parsed = normalizeAppointmentTime(appointment?.appointmentTime || '')
  const duration = normalizeDuration(appointment?.duration)
  const rows = []
  for (let offset = 0; offset < duration; offset += 1) {
    const nextHour = parsed.slotHour + offset
    if (nextHour > 23) break
    rows.push(buildSlotText(parsed.slotDate, nextHour))
  }
  return rows
}

function findAppointmentCoveringSlot(appointments, teacherId, slotText, excludeAppointmentId = null) {
  return (
    appointments.find((item) => {
      if (Number(item.teacherId) !== Number(teacherId)) return false
      if (excludeAppointmentId && Number(item.id) === Number(excludeAppointmentId)) return false
      if (INACTIVE_APPOINTMENT_STATUS.includes(item.status)) return false
      try {
        return getAppointmentCoveredSlotTexts(item).includes(slotText)
      } catch {
        return item.appointmentTime === slotText
      }
    }) || null
  )
}

function normalizeRequirementWeeklySlots(requirement) {
  const raw = Array.isArray(requirement?.weeklySlots) ? requirement.weeklySlots : []
  const slots = []
  raw.forEach((item) => {
    const weekday = Number(item?.weekday)
    const startHour = Number(item?.startHour)
    const endHour = Number(item?.endHour)
    if (
      Number.isInteger(weekday) &&
      weekday >= 0 &&
      weekday <= 6 &&
      Number.isInteger(startHour) &&
      startHour >= 0 &&
      startHour <= 23 &&
      Number.isInteger(endHour) &&
      endHour >= 1 &&
      endHour <= 24 &&
      startHour < endHour
    ) {
      slots.push({ weekday, startHour, endHour })
    }
  })
  return slots
}

function requirementMatches(requirement, slotDate, slotHour, duration = 1) {
  if (!requirement) return true
  const startDate = requirement.startDate || requirement.dateRange?.[0] || ''
  const endDate = requirement.endDate || requirement.dateRange?.[1] || ''
  if (!inDateRange(slotDate, startDate, endDate)) return false

  const weeklySlots = normalizeRequirementWeeklySlots(requirement)
  if (!weeklySlots.length) return true

  const weekday = weekdayFromDate(parseDateText(slotDate, 'slotDate'))
  return weeklySlots.some((row) => row.weekday === weekday && slotHour >= row.startHour && slotHour + duration <= row.endHour)
}

function buildAvailabilitySetMock(teacherId, startDateText, endDateText) {
  const available = new Set()
  const teacherTemplates = readList(TEMPLATE_KEY, []).filter(
    (item) => Number(item.teacherId) === Number(teacherId) && item.isEnabled !== false,
  )

  let cursor = parseDateText(startDateText, 'startDate')
  const endDate = parseDateText(endDateText, 'endDate')
  while (cursor <= endDate) {
    const dateText = formatDate(cursor)
    const weekday = weekdayFromDate(cursor)
    teacherTemplates.forEach((row) => {
      if (Number(row.weekday) !== weekday) return
      const startHour = Number(row.startHour)
      const endHour = Number(row.endHour)
      if (!Number.isInteger(startHour) || !Number.isInteger(endHour) || startHour >= endHour) return
      for (let hour = startHour; hour < endHour; hour += 1) {
        available.add(buildSlotText(dateText, hour))
      }
    })
    cursor = addDays(cursor, 1)
  }

  const legacySlots = readList(SLOT_KEY, []).filter(
    (item) =>
      Number(item.teacherId) === Number(teacherId) &&
      item.isEnabled !== false &&
      inDateRange(item.slotDate, startDateText, endDateText),
  )
  legacySlots.forEach((row) => {
    const hour = Number(row.slotHour)
    if (Number.isInteger(hour) && hour >= 0 && hour <= 23) {
      available.add(buildSlotText(row.slotDate, hour))
    }
  })

  const exceptions = readList(EXCEPTION_KEY, [])
    .filter(
      (item) => Number(item.teacherId) === Number(teacherId) && inDateRange(item.slotDate, startDateText, endDateText),
    )
    .sort((a, b) => {
      const aKey = `${a.slotDate}-${a.updatedAt || ''}-${a.id || 0}`
      const bKey = `${b.slotDate}-${b.updatedAt || ''}-${b.id || 0}`
      return aKey.localeCompare(bKey)
    })
  exceptions.forEach((row) => {
    const startHour = Number(row.startHour)
    const endHour = Number(row.endHour)
    if (!Number.isInteger(startHour) || !Number.isInteger(endHour) || startHour >= endHour) return
    for (let hour = startHour; hour < endHour; hour += 1) {
      const key = buildSlotText(row.slotDate, hour)
      if (row.isAvailable) available.add(key)
      else available.delete(key)
    }
  })
  return available
}

function buildSlotRowsMock(teacherId, params = {}) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startDateText = params.startDate || formatDate(today)
  const endDateText = params.endDate || formatDate(addDays(today, LOOKAHEAD_DAYS - 1))
  if (endDateText < startDateText) return []

  const requirementId = params.requirementId ? Number(params.requirementId) : null
  const requirement = requirementId
    ? readList(REQUIREMENT_KEY, []).find((item) => Number(item.id) === requirementId) || null
    : null
  const availableSet = buildAvailabilitySetMock(teacherId, startDateText, endDateText)

  const rows = []
  let cursor = parseDateText(startDateText, 'startDate')
  const endDate = parseDateText(endDateText, 'endDate')
  while (cursor <= endDate) {
    const slotDate = formatDate(cursor)
    for (let slotHour = 0; slotHour < 24; slotHour += 1) {
      const slotText = buildSlotText(slotDate, slotHour)
      if (!availableSet.has(slotText)) continue
      if (!requirementMatches(requirement, slotDate, slotHour, 1)) continue
      rows.push({
        id: Number(`${teacherId}${slotDate.replace(/-/g, '')}${String(slotHour).padStart(2, '0')}`),
        teacherId: Number(teacherId),
        slotDate,
        slotHour,
        slotText,
        isBooked: false,
        appointmentId: null,
        appointmentStatus: '',
        studentId: null,
        maxDuration: 0,
        updatedAt: new Date().toISOString(),
      })
    }
    cursor = addDays(cursor, 1)
  }

  rows.sort((a, b) => {
    const aKey = `${a.slotDate} ${String(a.slotHour).padStart(2, '0')}`
    const bKey = `${b.slotDate} ${String(b.slotHour).padStart(2, '0')}`
    return aKey.localeCompare(bKey)
  })

  const appointments = readList(APPOINTMENT_KEY, [])
  rows.forEach((row) => {
    const appt = findAppointmentCoveringSlot(appointments, teacherId, row.slotText)
    if (appt) {
      row.isBooked = true
      row.appointmentId = appt.id
      row.appointmentStatus = appt.status || ''
      row.studentId = appt.studentId || null
    }
  })

  const byDayHour = new Map()
  rows.forEach((row) => {
    byDayHour.set(`${row.slotDate}-${row.slotHour}`, row)
  })

  rows.forEach((row) => {
    if (row.isBooked) {
      row.maxDuration = 0
      return
    }
    let count = 0
    for (let hour = Number(row.slotHour); hour <= 23; hour += 1) {
      const key = `${row.slotDate}-${hour}`
      const current = byDayHour.get(key)
      if (!current || current.isBooked) break
      if (!requirementMatches(requirement, row.slotDate, row.slotHour, count + 1)) break
      count += 1
    }
    row.maxDuration = count
  })

  return rows
}

export async function addTeacherSlotsApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.TEACHER_SLOT_ADD, payload)
  }

  const teacherId = Number(payload?.teacherId)
  if (!teacherId) {
    throw new Error('teacherId 为必填项')
  }

  const slotDate = normalizeSlotDateText(payload?.slotDate || payload?.date)
  if (!isWithinLookaheadDays(slotDate, LOOKAHEAD_DAYS)) {
    throw new Error(`仅支持设置未来 ${LOOKAHEAD_DAYS} 天内的时段`)
  }

  const hours = normalizeSlotHours(payload)
  const exceptions = readList(EXCEPTION_KEY, [])
  let createdCount = 0

  hours.forEach((hour) => {
    const idx = exceptions.findIndex(
      (item) =>
        Number(item.teacherId) === teacherId &&
        item.slotDate === slotDate &&
        Number(item.startHour) === hour &&
        Number(item.endHour) === hour + 1,
    )
    if (idx >= 0) {
      if (!exceptions[idx].isAvailable) {
        exceptions[idx].isAvailable = true
        exceptions[idx].updatedAt = new Date().toISOString()
        createdCount += 1
      }
      return
    }
    exceptions.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      teacherId,
      slotDate,
      startHour: hour,
      endHour: hour + 1,
      isAvailable: true,
      note: 'legacy-slot-add',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    createdCount += 1
  })

  writeList(EXCEPTION_KEY, exceptions)
  const slots = await listTeacherSlotsApi({ teacherId })
  return {
    created: createdCount,
    slots,
  }
}

export async function listTeacherSlotsApi(params = {}) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.TEACHER_SLOT_LIST, { params })
  }

  const teacherId = Number(params?.teacherId)
  if (!teacherId) {
    throw new Error('teacherId 为必填项')
  }

  return buildSlotRowsMock(teacherId, params)
}

export async function listTeacherAvailabilityTemplatesApi(params = {}) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.TEACHER_AVAILABILITY_TEMPLATE_LIST, { params })
  }

  const teacherId = Number(params?.teacherId)
  if (!teacherId) {
    throw new Error('teacherId 为必填项')
  }

  return readList(TEMPLATE_KEY, [])
    .filter((item) => Number(item.teacherId) === teacherId)
    .sort((a, b) => {
      const aKey = `${a.weekday}-${String(a.startHour).padStart(2, '0')}`
      const bKey = `${b.weekday}-${String(b.startHour).padStart(2, '0')}`
      return aKey.localeCompare(bKey)
    })
}

export async function saveTeacherAvailabilityTemplatesApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.TEACHER_AVAILABILITY_TEMPLATE_SAVE, payload)
  }

  const teacherId = Number(payload?.teacherId)
  if (!teacherId) {
    throw new Error('teacherId 为必填项')
  }
  if (!Array.isArray(payload?.templates)) {
    throw new Error('templates 必须是数组')
  }

  const normalized = []
  const seen = new Set()
  payload.templates.forEach((row, index) => {
    const weekday = Number(row?.weekday)
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
      throw new Error(`templates[${index}].weekday 必须在 0-6 范围内`)
    }
    const { startHour, endHour } = normalizeHourRange(row?.startHour, row?.endHour, `templates[${index}]`)
    const isEnabled = row?.isEnabled !== false
    if (!isEnabled) return
    const key = `${weekday}-${startHour}-${endHour}`
    if (seen.has(key)) return
    seen.add(key)
    normalized.push({
      id: Date.now() + normalized.length,
      teacherId,
      weekday,
      startHour,
      endHour,
      isEnabled: true,
      updatedAt: new Date().toISOString(),
    })
  })

  const current = readList(TEMPLATE_KEY, [])
  const next = current.filter((item) => Number(item.teacherId) !== teacherId).concat(normalized)
  writeList(TEMPLATE_KEY, next)
  return { templates: normalized }
}

export async function listTeacherAvailabilityExceptionsApi(params = {}) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.TEACHER_AVAILABILITY_EXCEPTION_LIST, { params })
  }

  const teacherId = Number(params?.teacherId)
  if (!teacherId) {
    throw new Error('teacherId 为必填项')
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startDate = params.startDate || formatDate(today)
  const endDate = params.endDate || formatDate(addDays(today, 29))

  return readList(EXCEPTION_KEY, [])
    .filter(
      (item) =>
        Number(item.teacherId) === teacherId &&
        inDateRange(item.slotDate, startDate, endDate),
    )
    .sort((a, b) => {
      const aKey = `${a.slotDate}-${String(a.startHour).padStart(2, '0')}`
      const bKey = `${b.slotDate}-${String(b.startHour).padStart(2, '0')}`
      return aKey.localeCompare(bKey)
    })
}

export async function upsertTeacherAvailabilityExceptionApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.TEACHER_AVAILABILITY_EXCEPTION_UPSERT, payload)
  }

  const teacherId = Number(payload?.teacherId)
  if (!teacherId) {
    throw new Error('teacherId 为必填项')
  }
  const slotDate = normalizeSlotDateText(payload?.slotDate || payload?.date)
  const isAvailable = payload?.isAvailable === true
  const note = String(payload?.note || '').slice(0, 128)

  const ranges = []
  if (Array.isArray(payload?.hours)) {
    const hours = normalizeSlotHours(payload)
    hours.forEach((hour) => ranges.push({ startHour: hour, endHour: hour + 1 }))
  } else if (payload?.slotHour !== undefined && payload?.startHour === undefined && payload?.endHour === undefined) {
    const hour = Number(payload.slotHour)
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
      throw new Error('slotHour 必须在 0-23 范围内')
    }
    ranges.push({ startHour: hour, endHour: hour + 1 })
  } else {
    ranges.push(normalizeHourRange(payload?.startHour, payload?.endHour))
  }

  const list = readList(EXCEPTION_KEY, [])
  const itemId = payload?.id ? Number(payload.id) : null
  if (itemId) {
    if (ranges.length !== 1) {
      throw new Error('更新单条例外时不支持同时提交多段 hours')
    }
    const idx = list.findIndex((item) => Number(item.id) === itemId && Number(item.teacherId) === teacherId)
    if (idx < 0) {
      throw new Error('例外记录不存在')
    }
    list[idx] = {
      ...list[idx],
      slotDate,
      startHour: ranges[0].startHour,
      endHour: ranges[0].endHour,
      isAvailable,
      note,
      updatedAt: new Date().toISOString(),
    }
    writeList(EXCEPTION_KEY, list)
    return { exception: list[idx], created: false }
  }

  let created = 0
  let updated = 0
  const rows = []
  ranges.forEach((range) => {
    const idx = list.findIndex(
      (item) =>
        Number(item.teacherId) === teacherId &&
        item.slotDate === slotDate &&
        Number(item.startHour) === Number(range.startHour) &&
        Number(item.endHour) === Number(range.endHour),
    )
    if (idx >= 0) {
      const next = {
        ...list[idx],
        isAvailable,
        note: note || list[idx].note || '',
        updatedAt: new Date().toISOString(),
      }
      list[idx] = next
      rows.push(next)
      updated += 1
      return
    }
    const item = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      teacherId,
      slotDate,
      startHour: range.startHour,
      endHour: range.endHour,
      isAvailable,
      note,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    list.push(item)
    rows.push(item)
    created += 1
  })

  writeList(EXCEPTION_KEY, list)
  return { exceptions: rows, created, updated }
}

export async function deleteTeacherAvailabilityExceptionApi(idOrPayload) {
  const payload = typeof idOrPayload === 'object' ? idOrPayload : { id: idOrPayload }
  if (!isMockMode()) {
    return http.post(ENDPOINTS.TEACHER_AVAILABILITY_EXCEPTION_DELETE, payload)
  }

  const id = Number(payload?.id)
  if (!id) {
    throw new Error('id 为必填项')
  }

  const list = readList(EXCEPTION_KEY, [])
  const next = list.filter((item) => Number(item.id) !== id)
  if (next.length === list.length) {
    throw new Error('例外记录不存在')
  }
  writeList(EXCEPTION_KEY, next)
  return { success: true }
}

export async function createAppointmentApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.APPOINTMENT_CREATE, payload)
  }

  const teacherId = Number(payload?.teacherId)
  if (!teacherId) {
    throw new Error('teacherId 为必填项')
  }

  const appointments = readList(APPOINTMENT_KEY, [])
  const normalized = normalizeAppointmentTime(payload?.appointmentTime)
  if (!isWithinLookaheadDays(normalized.slotDate, LOOKAHEAD_DAYS)) {
    throw new Error(`仅支持预约未来 ${LOOKAHEAD_DAYS} 天内的时段`)
  }

  const duration = Number(payload?.duration || 0)
  if (!Number.isInteger(duration) || duration <= 0) {
    throw new Error('预约时间、科目、时长均为必填项')
  }

  const slotRows = await listTeacherSlotsApi({
    teacherId,
    requirementId: payload?.requirementId,
  })
  const selectedSlot = slotRows.find((item) => item.slotText === normalized.slotText)
  if (!selectedSlot) {
    throw new Error('该时段不在老师可预约范围内')
  }
  if (selectedSlot.isBooked || selectedSlot.maxDuration <= 0) {
    throw new Error('该时段已被预约，请选择其他时间')
  }
  if (duration > Number(selectedSlot.maxDuration || 0)) {
    throw new Error(`当前起始时段最多可预约 ${selectedSlot.maxDuration} 小时`)
  }

  const profiles = readList(PROFILE_KEY, [])
  const teacherProfile = profiles.find((item) => Number(item.userId) === teacherId)
  const hourFee = Number(payload?.fee ?? teacherProfile?.fee ?? 100)

  const item = {
    id: Date.now(),
    ...payload,
    ...normalizeRegion(payload),
    appointmentTime: normalized.slotText,
    paymentStatus: 'unpaid',
    paymentAmount: Number(payload?.paymentAmount || duration * hourFee),
    status: 'pending_payment',
    rejectReason: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  appointments.unshift(item)
  writeList(APPOINTMENT_KEY, appointments)
  return item
}

export async function listTeacherPendingAppointmentsApi(teacherId) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.APPOINTMENT_PENDING_TEACHER, { params: { teacherId } })
  }
  const list = readList(APPOINTMENT_KEY, [])
  return list.filter((item) => item.teacherId === teacherId && item.status === 'pending' && item.paymentStatus === 'paid')
}

export async function listSchedulesApi(params) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.APPOINTMENT_SCHEDULE_LIST, { params })
  }
  const list = readList(APPOINTMENT_KEY, [])
  return list.filter((item) => {
    if (params?.role === 'teacher') {
      return item.teacherId === params.userId && item.status !== 'pending_payment'
    }
    if (params?.role === 'student') {
      return item.studentId === params.userId
    }
    return true
  })
}

export async function payAppointmentApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.APPOINTMENT_PAY, payload)
  }
  const list = readList(APPOINTMENT_KEY, [])
  const index = list.findIndex((item) => item.id === payload.appointmentId || item.id === payload.id)
  if (index < 0) {
    throw new Error('预约记录不存在')
  }
  if (list[index].paymentStatus === 'paid') {
    throw new Error('该预约已支付')
  }
  list[index].paymentStatus = 'paid'
  list[index].status = 'pending'
  list[index].paidAt = new Date().toISOString()
  list[index].updatedAt = new Date().toISOString()
  writeList(APPOINTMENT_KEY, list)
  return list[index]
}

export async function updateAppointmentStatusApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.APPOINTMENT_UPDATE_STATUS, payload)
  }
  const list = readList(APPOINTMENT_KEY, [])
  const index = list.findIndex((item) => item.id === payload.id)
  if (index < 0) {
    throw new Error('预约记录不存在')
  }
  list[index].status = payload.status
  list[index].updatedAt = new Date().toISOString()
  list[index].rejectReason = payload.rejectReason || ''
  if (['rejected', 'cancelled'].includes(payload.status) && list[index].paymentStatus === 'paid') {
    list[index].paymentStatus = 'refunded'
  }
  if (payload.status === 'completed') {
    settleMockAppointment(list[index])
  }
  writeList(APPOINTMENT_KEY, list)

  if (payload.requirementId) {
    if (payload.status === 'confirmed') {
      updateRequirementStatus(payload.requirementId, '已匹配')
    }
    if (payload.status === 'rejected') {
      updateRequirementStatus(payload.requirementId, '匹配中')
    }
  }
  return list[index]
}

export function listAllAppointmentsForAdmin() {
  return readList(APPOINTMENT_KEY, [])
}
