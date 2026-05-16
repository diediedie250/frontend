<template>
  <div class="page-card">
    <h2 class="page-title">发布学习需求</h2>
    <a-form ref="formRef" layout="vertical" :model="formState" :rules="rules" @finish="onSubmit">
      <a-form-item label="补习科目" name="subjects">
        <a-select v-model:value="formState.subjects" mode="multiple" :options="subjectOptions" />
      </a-form-item>

      <a-row :gutter="[16, 0]">
        <a-col :xs="24" :md="12">
          <a-form-item label="学生年级" name="grade">
            <a-select v-model:value="formState.grade" :options="gradeOptions" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12">
          <a-form-item label="院校偏好" name="schoolPreference">
            <a-select v-model:value="formState.schoolPreference" :options="schoolPreferenceOptions" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="[16, 0]">
        <a-col :xs="24" :md="12">
          <a-form-item label="所在地区" name="region">
            <a-cascader v-model:value="formState.region" :options="regionOptions" placeholder="请选择省 / 市 / 区" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="[16, 0]">
        <a-col :xs="24" :md="10">
          <a-form-item label="补习日期范围" name="dateRange">
            <a-range-picker
              v-model:value="formState.dateRange"
              style="width: 100%"
              format="YYYY-MM-DD"
              :disabled-date="disablePastDate"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="6">
          <a-form-item label="单次时长（小时）" name="sessionDuration">
            <a-select v-model:value="formState.sessionDuration" :options="sessionDurationOptions" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="8">
          <a-form-item label="预算（元/小时）" name="budget">
            <a-input-number v-model:value="formState.budget" :min="0" :precision="2" style="width: 100%" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-form-item label="每周时间偏好（整点）">
        <div class="weekly-grid">
          <div v-for="row in weeklySlotRows" :key="row.weekday" class="weekly-row">
            <div class="weekday-cell">
              <a-switch v-model:checked="row.enabled" />
              <span class="weekday-name">{{ row.label }}</span>
            </div>
            <div class="hour-cell">
              <a-select
                v-model:value="row.startHour"
                :disabled="!row.enabled"
                :options="hourStartOptions"
                style="width: 110px"
              />
              <span class="hour-sep">到</span>
              <a-select
                v-model:value="row.endHour"
                :disabled="!row.enabled"
                :options="hourEndOptions"
                style="width: 110px"
              />
            </div>
          </div>
        </div>
        <div class="hint">至少启用 1 个时段；系统按整点匹配，不支持分钟。</div>
      </a-form-item>

      <a-form-item label="需求描述" name="description">
        <a-textarea v-model:value="formState.description" :maxlength="400" show-count :rows="4" />
      </a-form-item>

      <a-form-item>
        <a-button type="primary" html-type="submit" :loading="submitting">提交需求</a-button>
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { gradeOptions, schoolPreferenceOptions, subjectOptions } from '@/constants/options'
import { fallbackRegionOptions } from '@/constants/regions'
import { getRegionOptionsApi } from '@/api/modules/meta'
import { createRequirementApi } from '@/api/modules/student'
import { nonNegativeNumberValidator } from '@/utils/validators'

const router = useRouter()
const authStore = useAuthStore()
const submitting = ref(false)
const formRef = ref()
const regionOptions = ref(fallbackRegionOptions)

const weekdayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const weeklySlotRows = reactive(
  weekdayLabels.map((label, weekday) => ({
    weekday,
    label,
    enabled: weekday <= 4,
    startHour: 19,
    endHour: 21,
  })),
)

const formState = reactive({
  subjects: [],
  grade: undefined,
  schoolPreference: 'any',
  region: [],
  budget: 200,
  dateRange: [],
  sessionDuration: 2,
  description: '',
})

const sessionDurationOptions = Array.from({ length: 6 }).map((_, i) => ({
  value: i + 1,
  label: `${i + 1} 小时`,
}))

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

const rules = {
  subjects: [{ required: true, type: 'array', min: 1, message: '请选择补习科目' }],
  grade: [{ required: true, message: '请选择学生年级' }],
  region: [{ required: true, type: 'array', min: 2, message: '请选择所在地区' }],
  dateRange: [{ required: true, type: 'array', min: 2, message: '请选择补习日期范围' }],
  budget: [{ validator: nonNegativeNumberValidator, trigger: 'change' }],
}

function disablePastDate(current) {
  if (!current) return false
  const dateObj = current?.toDate ? current.toDate() : new Date(current)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return dateObj < today
}

function buildWeeklySlots() {
  const slots = weeklySlotRows
    .filter((row) => row.enabled)
    .map((row) => ({
      weekday: row.weekday,
      startHour: Number(row.startHour),
      endHour: Number(row.endHour),
    }))

  if (!slots.length) {
    throw new Error('请至少启用 1 个每周时段')
  }
  slots.forEach((row) => {
    if (!Number.isInteger(row.startHour) || !Number.isInteger(row.endHour)) {
      throw new Error('时段必须是整数小时')
    }
    if (row.startHour < 0 || row.startHour > 23 || row.endHour < 1 || row.endHour > 24 || row.startHour >= row.endHour) {
      throw new Error('每周时段范围不合法，请检查开始/结束时间')
    }
  })
  return slots
}

function buildTutoringTimeText(startDate, endDate, duration, weeklySlots) {
  const slotText = weeklySlots
    .map(
      (row) =>
        `${weekdayLabels[row.weekday]} ${String(row.startHour).padStart(2, '0')}:00-${String(row.endHour).padStart(2, '0')}:00`,
    )
    .join('；')
  return `${startDate} 至 ${endDate} | 单次${duration}小时 | ${slotText}`
}

async function loadRegions() {
  try {
    regionOptions.value = await getRegionOptionsApi()
  } catch {
    regionOptions.value = fallbackRegionOptions
  }
}

async function onSubmit() {
  submitting.value = true
  try {
    if (!formState.dateRange?.length || !formState.dateRange[0] || !formState.dateRange[1]) {
      throw new Error('请选择补习日期范围')
    }

    const weeklySlots = buildWeeklySlots()
    const startDate = formState.dateRange[0].format('YYYY-MM-DD')
    const endDate = formState.dateRange[1].format('YYYY-MM-DD')
    const sessionDuration = Number(formState.sessionDuration || 1)

    const payload = {
      userId: authStore.user?.id,
      subjects: formState.subjects,
      grade: formState.grade,
      schoolPreference: formState.schoolPreference,
      region: formState.region,
      budgetMin: Number(formState.budget),
      budgetMax: Number(formState.budget),
      dateRange: [startDate, endDate],
      startDate,
      endDate,
      sessionDuration,
      weeklySlots,
      tutoringTime: buildTutoringTimeText(startDate, endDate, sessionDuration, weeklySlots),
      description: formState.description,
    }

    const created = await createRequirementApi(payload)
    message.success('需求发布成功')
    router.push(`/student/match/ahp/${created.id}`)
  } catch (error) {
    message.error(error?.message || '发布失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

onMounted(loadRegions)
</script>

<style scoped>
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
  min-width: 100px;
}

.weekday-name {
  color: #1f2d3d;
}

.hour-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hour-sep {
  color: #617285;
}

.hint {
  margin-top: 8px;
  color: #617285;
  font-size: 12px;
}

@media (max-width: 768px) {
  .weekly-row {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
