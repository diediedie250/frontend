<template>
  <div class="teacher-profile-page">
    <section class="page-card">
      <h2 class="page-title">教师资料管理与认证</h2>

      <a-alert
        class="status-box"
        :type="statusInfo.type"
        show-icon
        :message="`认证状态：${statusInfo.text}`"
        :description="statusDescription"
      />

      <a-form ref="formRef" layout="vertical" :model="formState" :rules="rules">
        <a-row :gutter="[16, 0]">
          <a-col :xs="24" :md="8">
            <a-form-item label="姓名" name="name">
              <a-input v-model:value="formState.name" placeholder="请输入姓名" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="8">
            <a-form-item label="手机号" name="phone">
              <a-input v-model:value="formState.phone" placeholder="请输入手机号" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="8">
            <a-form-item label="可授课区域" name="teachAreas">
              <a-select
                v-model:value="formState.teachAreas"
                mode="multiple"
                :options="districtOptions"
                placeholder="请选择可授课区域（可多选）"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item label="擅长科目" name="subjects">
          <a-select v-model:value="formState.subjects" mode="multiple" :options="subjectOptions" />
        </a-form-item>

        <a-row :gutter="[16, 0]">
          <a-col :xs="24" :md="12">
            <a-form-item label="可授课学龄" name="teachingLevels">
              <a-select v-model:value="formState.teachingLevels" mode="multiple" :options="teachingLevelOptions" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12">
            <a-form-item label="院校层次" name="collegeLevel">
              <a-select v-model:value="formState.collegeLevel" allow-clear :options="collegeLevelOptions" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="[16, 0]">
          <a-col :xs="24" :md="8">
            <a-form-item label="家教次数" name="tutoringSessions">
              <a-input-number v-model:value="formState.tutoringSessions" :min="0" :max="999999" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="8">
            <a-form-item label="家教总时长（小时）" name="tutoringHours">
              <a-input-number
                v-model:value="formState.tutoringHours"
                :min="0"
                :max="999999"
                :precision="1"
                :step="0.5"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="8">
            <a-form-item label="收费标准（元/小时）" name="fee">
              <a-input-number v-model:value="formState.fee" :min="0" :precision="2" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item label="个人简介" name="intro">
          <a-textarea v-model:value="formState.intro" :rows="4" :maxlength="500" show-count />
        </a-form-item>

        <a-form-item label="头像上传（media/avatars/）">
          <a-upload
            v-model:file-list="avatarList"
            list-type="picture-card"
            :max-count="1"
            :custom-request="handleAvatarUpload"
            :before-upload="beforeImageUpload"
            @remove="onRemoveAvatar"
          >
            <div>上传头像</div>
          </a-upload>
        </a-form-item>

        <a-form-item label="学生证上传（media/certificates/）">
          <a-upload
            v-model:file-list="fileList"
            list-type="picture-card"
            :custom-request="handleCertificateUpload"
            :before-upload="beforeImageUpload"
            @remove="onRemoveCert"
          >
            <div>上传学生证</div>
          </a-upload>
        </a-form-item>

        <a-space>
          <a-button :loading="savingDraft" @click="saveDraft">保存草稿</a-button>
          <a-button type="primary" :loading="submitting" @click="submitVerify">提交认证</a-button>
        </a-space>
      </a-form>
    </section>

    <section class="page-card">
      <h3 class="section-title">每周可授课模板</h3>
      <p class="section-sub">按周配置固定可授课时间，系统会自动展开到未来时段。</p>

      <div class="weekly-grid">
        <div v-for="row in templateRows" :key="row.weekday" class="weekly-row">
          <div class="weekday-cell">
            <a-switch v-model:checked="row.enabled" />
            <span>{{ row.label }}</span>
          </div>
          <div class="hour-cell">
            <a-select
              v-model:value="row.startHour"
              :options="hourStartOptions"
              :disabled="!row.enabled"
              style="width: 110px"
            />
            <span>到</span>
            <a-select
              v-model:value="row.endHour"
              :options="hourEndOptions"
              :disabled="!row.enabled"
              style="width: 110px"
            />
          </div>
        </div>
      </div>

      <div class="toolbar">
        <a-button type="primary" :loading="templateSaving" @click="saveTemplates">保存每周模板</a-button>
        <a-button :loading="slotLoading || exceptionLoading" @click="reloadAvailability">刷新</a-button>
      </div>
    </section>

    <section class="page-card">
      <h3 class="section-title">指定日期例外</h3>
      <p class="section-sub">用于临时加班或请假，优先级高于每周模板。</p>

      <div class="toolbar">
        <a-date-picker
          v-model:value="exceptionDate"
          :disabled-date="disabledExceptionDate"
          placeholder="选择日期"
          style="width: 160px"
        />
        <a-select v-model:value="exceptionMode" :options="exceptionModeOptions" style="width: 130px" />
        <a-select v-model:value="exceptionStartHour" :options="hourStartOptions" style="width: 110px" />
        <span>到</span>
        <a-select v-model:value="exceptionEndHour" :options="hourEndOptions" style="width: 110px" />
        <a-input v-model:value="exceptionNote" placeholder="备注（可选）" style="width: 220px" />
        <a-button type="primary" :loading="exceptionSaving" @click="addException">添加例外</a-button>
      </div>

      <a-table :columns="exceptionColumns" :data-source="exceptionList" row-key="id" :loading="exceptionLoading" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'modeText'">
            <a-tag :color="record.isAvailable ? 'success' : 'warning'">
              {{ record.isAvailable ? '开放' : '关闭' }}
            </a-tag>
          </template>
          <template v-else-if="column.dataIndex === 'timeRange'">
            {{ formatHourRange(record.startHour, record.endHour) }}
          </template>
          <template v-else-if="column.dataIndex === 'actions'">
            <a-popconfirm title="确认删除该例外？" @confirm="removeException(record)">
              <a-button type="link" danger size="small">删除</a-button>
            </a-popconfirm>
          </template>
        </template>
      </a-table>
    </section>

    <section class="page-card">
      <h3 class="section-title">未来14天可预约时段预览</h3>
      <p class="section-sub">学生只能预约“可预约”状态时段；被占用后会自动显示为“已占用”。</p>

      <a-table :columns="slotColumns" :data-source="slotList" row-key="id" :loading="slotLoading">
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'slotHour'">
            {{ String(record.slotHour).padStart(2, '0') }}:00
          </template>
          <template v-else-if="column.dataIndex === 'status'">
            <a-tag :color="record.isBooked ? 'default' : 'success'">
              {{ record.isBooked ? '已占用' : '可预约' }}
            </a-tag>
          </template>
          <template v-else-if="column.dataIndex === 'appointmentStatus'">
            {{ record.appointmentStatus || '-' }}
          </template>
        </template>
      </a-table>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { collegeLevelOptions, subjectOptions, teachingLevelOptions } from '@/constants/options'
import { fallbackRegionOptions } from '@/constants/regions'
import { getRegionOptionsApi } from '@/api/modules/meta'
import { uploadAvatarApi, uploadCertificateApi } from '@/api/modules/upload'
import { nonNegativeNumberValidator, phoneValidator } from '@/utils/validators'
import { getTeacherProfileApi, saveTeacherProfileDraftApi, submitTeacherVerifyApi } from '@/api/modules/teacher'
import {
  deleteTeacherAvailabilityExceptionApi,
  listTeacherAvailabilityExceptionsApi,
  listTeacherAvailabilityTemplatesApi,
  listTeacherSlotsApi,
  saveTeacherAvailabilityTemplatesApi,
  upsertTeacherAvailabilityExceptionApi,
} from '@/api/modules/appointment'

const authStore = useAuthStore()
const formRef = ref()
const savingDraft = ref(false)
const submitting = ref(false)
const avatarList = ref([])
const fileList = ref([])
const regionOptions = ref(fallbackRegionOptions)

const templateSaving = ref(false)
const templateRows = reactive(
  ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((label, weekday) => ({
    weekday,
    label,
    enabled: weekday <= 4,
    startHour: 19,
    endHour: 21,
  })),
)

const exceptionDate = ref(null)
const exceptionMode = ref('close')
const exceptionStartHour = ref(19)
const exceptionEndHour = ref(21)
const exceptionNote = ref('')
const exceptionSaving = ref(false)
const exceptionLoading = ref(false)
const exceptionList = ref([])

const slotLoading = ref(false)
const slotList = ref([])

const formState = reactive({
  name: '',
  phone: '',
  teachAreas: [],
  subjects: [],
  teachingLevels: [],
  collegeLevel: undefined,
  tutoringSessions: 0,
  tutoringHours: 0,
  fee: 0,
  intro: '',
  verifyStatus: 'draft',
  rejectReason: '',
  avatar: '',
})

const rules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ validator: phoneValidator, trigger: 'blur' }],
  teachAreas: [{ required: true, type: 'array', min: 1, message: '请至少选择一个可授课区域' }],
  subjects: [{ required: true, type: 'array', min: 1, message: '请至少选择一个科目' }],
  teachingLevels: [{ required: true, type: 'array', min: 1, message: '请至少选择一个可授课学龄' }],
  tutoringSessions: [{ validator: nonNegativeNumberValidator, trigger: 'change' }],
  tutoringHours: [{ validator: nonNegativeNumberValidator, trigger: 'change' }],
  fee: [{ validator: nonNegativeNumberValidator, trigger: 'change' }],
}

const districtOptions = computed(() => {
  const flattened = []
  const visited = new Set()
  const walk = (nodes) => {
    if (!Array.isArray(nodes)) return
    nodes.forEach((node) => {
      const children = Array.isArray(node?.children) ? node.children : []
      if (children.length) {
        walk(children)
        return
      }
      const value = String(node?.value || node?.label || '').trim()
      const label = String(node?.label || node?.value || '').trim()
      if (!value || !label || visited.has(value)) return
      visited.add(value)
      flattened.push({ label, value })
    })
  }
  walk(regionOptions.value)
  return flattened
})

const slotColumns = [
  { title: '日期', dataIndex: 'slotDate', width: 140 },
  { title: '整点时段', dataIndex: 'slotHour', width: 120 },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '预约状态', dataIndex: 'appointmentStatus', width: 120 },
  { title: '可连约时长', dataIndex: 'maxDuration', width: 120 },
]

const exceptionColumns = [
  { title: '日期', dataIndex: 'slotDate', width: 140 },
  { title: '时段', dataIndex: 'timeRange', width: 150 },
  { title: '类型', dataIndex: 'modeText', width: 100 },
  { title: '备注', dataIndex: 'note' },
  { title: '操作', dataIndex: 'actions', width: 90 },
]

const exceptionModeOptions = [
  { label: '关闭时段', value: 'close' },
  { label: '开放时段', value: 'open' },
]

const hourStartOptions = Array.from({ length: 24 }).map((_, hour) => ({
  value: hour,
  label: `${String(hour).padStart(2, '0')}:00`,
}))

const hourEndOptions = Array.from({ length: 24 }).map((_, index) => {
  const hour = index + 1
  return {
    value: hour,
    label: `${String(hour).padStart(2, '0')}:00`,
  }
})

const statusInfo = computed(() => {
  const map = {
    draft: { text: '草稿', type: 'info' },
    pending: { text: '待审核', type: 'warning' },
    approved: { text: '已通过', type: 'success' },
    rejected: { text: '已驳回', type: 'error' },
  }
  return map[formState.verifyStatus] || map.draft
})

const statusDescription = computed(() => {
  if (formState.verifyStatus === 'rejected' && formState.rejectReason) {
    return `驳回原因：${formState.rejectReason}`
  }
  if (formState.verifyStatus === 'pending') {
    return '审核中，请等待管理员处理。'
  }
  if (formState.verifyStatus === 'approved') {
    return '认证通过，可正常接单。'
  }
  return '请上传头像和学生证后提交认证。'
})

function formatHourRange(startHour, endHour) {
  return `${String(startHour).padStart(2, '0')}:00 - ${String(endHour).padStart(2, '0')}:00`
}

function disabledExceptionDate(current) {
  if (!current) return false
  const dateObj = current?.toDate ? current.toDate() : new Date(current)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const maxDate = new Date(today)
  maxDate.setDate(maxDate.getDate() + 59)
  return dateObj < today || dateObj > maxDate
}

function beforeImageUpload(file) {
  const isImage = file.type?.startsWith('image/')
  if (!isImage) {
    message.warning('仅支持上传图片文件')
    return false
  }
  const isLt5M = file.size / 1024 / 1024 < 5
  if (!isLt5M) {
    message.warning('图片大小不能超过 5MB')
    return false
  }
  return true
}

async function handleAvatarUpload(options) {
  const { file, onSuccess, onError } = options
  try {
    const res = await uploadAvatarApi(file)
    formState.avatar = res.path
    const target = avatarList.value.find((item) => item.uid === file.uid)
    if (target) {
      target.url = res.url
      target.serverPath = res.path
    }
    onSuccess?.(res, file)
  } catch (error) {
    onError?.(error)
  }
}

async function handleCertificateUpload(options) {
  const { file, onSuccess, onError } = options
  try {
    const res = await uploadCertificateApi(file)
    const target = fileList.value.find((item) => item.uid === file.uid)
    if (target) {
      target.url = res.url
      target.serverPath = res.path
    }
    onSuccess?.(res, file)
  } catch (error) {
    onError?.(error)
  }
}

function onRemoveAvatar() {
  formState.avatar = ''
}

function onRemoveCert(file) {
  const removedPath = resolveUploadPath(file)
  if (!removedPath) return true
  fileList.value = fileList.value.filter((item) => resolveUploadPath(item) !== removedPath)
  return true
}

function resolveUploadPath(item) {
  if (!item) return ''
  const fromServer = item.serverPath || item.response?.path || item.path
  if (fromServer) return fromServer
  const rawUrl = item.url || item.thumbUrl || ''
  if (typeof rawUrl === 'string') {
    if (rawUrl.startsWith('/media/')) return rawUrl.slice(1)
    if (rawUrl.startsWith('media/')) return rawUrl
    const mediaIndex = rawUrl.indexOf('/media/')
    if (mediaIndex >= 0) return rawUrl.slice(mediaIndex + 1)
  }
  return ''
}

function deriveExperienceYears(tutoringSessions, tutoringHours) {
  const sessions = Math.max(0, Number(tutoringSessions || 0))
  const hours = Math.max(0, Number(tutoringHours || 0))
  if (!sessions && !hours) return 0
  return Math.round(Math.max(sessions / 80, hours / 200))
}

function buildPrimaryRegion(teachAreas) {
  const normalizedAreas = Array.isArray(teachAreas)
    ? teachAreas.map((item) => String(item || '').trim()).filter(Boolean)
    : []
  if (!normalizedAreas.length) return []
  return ['贵州省', '贵阳市', normalizedAreas[0]]
}

function buildPayload() {
  const credentials = fileList.value.map((item) => resolveUploadPath(item)).filter(Boolean)
  const primaryRegion = buildPrimaryRegion(formState.teachAreas)
  return {
    userId: authStore.user?.id,
    name: formState.name,
    phone: formState.phone,
    region: primaryRegion,
    teachAreas: formState.teachAreas,
    subjects: formState.subjects,
    teachingLevels: formState.teachingLevels,
    collegeLevel: formState.collegeLevel,
    tutoringSessions: formState.tutoringSessions,
    tutoringHours: formState.tutoringHours,
    experience: deriveExperienceYears(formState.tutoringSessions, formState.tutoringHours),
    fee: formState.fee,
    intro: formState.intro,
    avatar: formState.avatar,
    credentials,
    clearCredentials: fileList.value.length === 0,
    verifyStatus: formState.verifyStatus,
  }
}

function resetTemplateRows() {
  templateRows.forEach((row) => {
    row.enabled = false
    row.startHour = 19
    row.endHour = 21
  })
}

function applyTemplateRows(templates) {
  resetTemplateRows()
  const grouped = {}
  ;(templates || []).forEach((item) => {
    const weekday = Number(item.weekday)
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return
    if (!grouped[weekday]) {
      grouped[weekday] = {
        startHour: Number(item.startHour),
        endHour: Number(item.endHour),
      }
      return
    }
    grouped[weekday].startHour = Math.min(grouped[weekday].startHour, Number(item.startHour))
    grouped[weekday].endHour = Math.max(grouped[weekday].endHour, Number(item.endHour))
  })

  templateRows.forEach((row) => {
    const found = grouped[row.weekday]
    if (!found) return
    row.enabled = true
    row.startHour = found.startHour
    row.endHour = found.endHour
  })
}

function buildTemplatePayload() {
  const templates = templateRows
    .filter((row) => row.enabled)
    .map((row) => ({
      weekday: row.weekday,
      startHour: Number(row.startHour),
      endHour: Number(row.endHour),
      isEnabled: true,
    }))

  templates.forEach((row) => {
    if (!Number.isInteger(row.startHour) || !Number.isInteger(row.endHour)) {
      throw new Error('模板时段必须为整数小时')
    }
    if (row.startHour < 0 || row.startHour > 23 || row.endHour < 1 || row.endHour > 24 || row.startHour >= row.endHour) {
      throw new Error('模板时段范围不合法，请检查开始/结束时间')
    }
  })
  return templates
}

async function loadRegionOptions() {
  try {
    regionOptions.value = await getRegionOptionsApi()
  } catch {
    regionOptions.value = fallbackRegionOptions
  }
}

async function loadProfile() {
  const profile = await getTeacherProfileApi(authStore.user?.id)
  if (!profile) return

  formState.name = profile.name || ''
  formState.phone = profile.phone || ''
  formState.subjects = profile.subjects || []
  formState.teachingLevels = profile.teachingLevels || profile.teaching_levels || []
  formState.collegeLevel = profile.collegeLevel || profile.college_level || undefined
  formState.tutoringSessions = Number(profile.tutoringSessions || profile.tutoring_sessions || 0)
  formState.tutoringHours = Number(profile.tutoringHours || profile.tutoring_hours || 0)
  formState.fee = Number(profile.fee || 0)
  formState.intro = profile.intro || ''
  formState.verifyStatus = profile.verifyStatus || 'draft'
  formState.rejectReason = profile.rejectReason || ''
  formState.teachAreas = profile.teachAreas || profile.teach_areas || (profile.district ? [profile.district] : [])
  formState.avatar = profile.avatar || ''

  avatarList.value = profile.avatar
    ? [
        {
          uid: 'avatar-0',
          name: profile.avatar.split('/').pop(),
          status: 'done',
          url: profile.avatarUrl || `/${profile.avatar}`,
          serverPath: profile.avatar,
        },
      ]
    : []

  fileList.value = (profile.credentials || []).map((path, index) => ({
    uid: `cert-${index}`,
    name: path.split('/').pop(),
    status: 'done',
    url: profile.credentialUrls?.[index] || `/${path}`,
    serverPath: path,
  }))
}

async function saveDraft() {
  savingDraft.value = true
  try {
    const payload = buildPayload()
    payload.verifyStatus = formState.verifyStatus === 'rejected' ? 'draft' : formState.verifyStatus
    await saveTeacherProfileDraftApi(payload)
    formState.verifyStatus = payload.verifyStatus
    message.success('草稿已保存')
  } catch (error) {
    message.error(error?.message || '保存失败')
  } finally {
    savingDraft.value = false
  }
}

async function submitVerify() {
  try {
    await formRef.value?.validate()
  } catch {
    message.warning('请先完成表单必填项')
    return
  }
  if (!formState.avatar) {
    message.warning('请先上传头像')
    return
  }
  if (!fileList.value.length) {
    message.warning('请至少上传一张学生证')
    return
  }

  submitting.value = true
  try {
    await saveTeacherProfileDraftApi(buildPayload())
    await submitTeacherVerifyApi({ userId: authStore.user?.id })
    formState.verifyStatus = 'pending'
    formState.rejectReason = ''
    message.success('已提交认证')
  } catch (error) {
    message.error(error?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

async function loadTemplates() {
  const rows = await listTeacherAvailabilityTemplatesApi({ teacherId: authStore.user?.id })
  applyTemplateRows(rows || [])
}

async function saveTemplates() {
  templateSaving.value = true
  try {
    const templates = buildTemplatePayload()
    await saveTeacherAvailabilityTemplatesApi({
      teacherId: authStore.user?.id,
      templates,
    })
    message.success('每周模板已保存')
    await reloadAvailability()
  } catch (error) {
    message.error(error?.message || '保存模板失败')
  } finally {
    templateSaving.value = false
  }
}

async function loadExceptions() {
  exceptionLoading.value = true
  try {
    const rows = await listTeacherAvailabilityExceptionsApi({
      teacherId: authStore.user?.id,
    })
    exceptionList.value = rows || []
  } catch (error) {
    message.error(error?.message || '加载例外失败')
  } finally {
    exceptionLoading.value = false
  }
}

async function addException() {
  if (!exceptionDate.value) {
    message.warning('请先选择日期')
    return
  }
  if (Number(exceptionStartHour.value) >= Number(exceptionEndHour.value)) {
    message.warning('结束时间必须晚于开始时间')
    return
  }

  exceptionSaving.value = true
  try {
    await upsertTeacherAvailabilityExceptionApi({
      teacherId: authStore.user?.id,
      slotDate: exceptionDate.value.format('YYYY-MM-DD'),
      startHour: Number(exceptionStartHour.value),
      endHour: Number(exceptionEndHour.value),
      isAvailable: exceptionMode.value === 'open',
      note: exceptionNote.value,
    })
    exceptionNote.value = ''
    message.success('例外已保存')
    await loadExceptions()
    await loadSlots()
  } catch (error) {
    message.error(error?.message || '保存例外失败')
  } finally {
    exceptionSaving.value = false
  }
}

async function removeException(record) {
  try {
    await deleteTeacherAvailabilityExceptionApi({ id: record.id, teacherId: authStore.user?.id })
    message.success('例外已删除')
    await loadExceptions()
    await loadSlots()
  } catch (error) {
    message.error(error?.message || '删除例外失败')
  }
}

async function loadSlots() {
  slotLoading.value = true
  try {
    slotList.value = await listTeacherSlotsApi({ teacherId: authStore.user?.id })
  } catch (error) {
    message.error(error?.message || '加载时段预览失败')
  } finally {
    slotLoading.value = false
  }
}

async function reloadAvailability() {
  await loadTemplates()
  await loadExceptions()
  await loadSlots()
}

onMounted(async () => {
  await loadRegionOptions()
  await loadProfile()
  await reloadAvailability()
})
</script>

<style scoped>
.teacher-profile-page {
  display: grid;
  gap: 16px;
}

.status-box {
  margin-bottom: 14px;
}

.section-title {
  margin: 0;
  font-size: 20px;
  color: #153f72;
}

.section-sub {
  margin: 8px 0 14px;
  color: #5c728a;
}

.toolbar {
  margin: 12px 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.weekly-grid {
  display: grid;
  gap: 10px;
}

.weekly-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid #eef2f7;
  border-radius: 8px;
  padding: 8px 10px;
}

.weekday-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 96px;
}

.hour-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 768px) {
  .weekly-row {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
