<template>
  <div class="page-card">
    <h2 class="page-title">发起预约（老师ID：{{ route.params.teacherId }}）</h2>

    <a-alert
      show-icon
      type="info"
      class="slot-hint"
      :message="`已加载 ${slotList.length} 个时段，可预约 ${availableSlotCount} 个`"
      :description="slotHintText"
    />

    <a-form ref="formRef" layout="vertical" :model="formState" :rules="rules" @finish="handleSubmit">
      <a-row :gutter="[16, 0]">
        <a-col :xs="24" :md="10">
          <a-form-item label="可预约时段" name="appointmentTime">
            <a-select
              v-model:value="formState.appointmentTime"
              :options="slotOptions"
              :loading="slotsLoading"
              show-search
              option-filter-prop="label"
              placeholder="请选择老师可预约整点时段"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="6">
          <a-form-item label="补习科目" name="subject">
            <a-select v-model:value="formState.subject" :options="subjectOptions" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="8">
          <a-form-item label="授课地区" name="region">
            <a-cascader v-model:value="formState.region" :options="regionOptions" placeholder="请选择省 / 市 / 区" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="[16, 0]">
        <a-col :xs="24" :md="8">
          <a-form-item label="补习时长（小时）" name="duration">
            <a-input-number
              v-model:value="formState.duration"
              :min="1"
              :max="maxDuration"
              :disabled="!formState.appointmentTime"
              style="width: 100%"
            />
          </a-form-item>
        </a-col>
      </a-row>

      <a-form-item label="备注" name="note">
        <a-textarea v-model:value="formState.note" :maxlength="200" show-count :rows="4" />
      </a-form-item>

      <a-form-item>
        <a-space>
          <a-button type="primary" html-type="submit" :loading="submitting" :disabled="availableSlotCount === 0">
            提交预约
          </a-button>
          <a-button :loading="slotsLoading" @click="loadTeacherSlots">刷新时段</a-button>
          <a-button @click="router.back()">返回</a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { subjectOptions } from '@/constants/options'
import { fallbackRegionOptions } from '@/constants/regions'
import { getRegionOptionsApi } from '@/api/modules/meta'
import { createAppointmentApi, listTeacherSlotsApi } from '@/api/modules/appointment'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const submitting = ref(false)
const slotsLoading = ref(false)
const formRef = ref()
const regionOptions = ref(fallbackRegionOptions)
const slotList = ref([])

const formState = reactive({
  appointmentTime: undefined,
  subject: undefined,
  region: [],
  duration: 1,
  note: '',
})

const slotOptions = computed(() =>
  slotList.value.map((slot) => ({
    label: `${slot.slotText}${slot.isBooked ? '（已占用）' : '（可预约）'}`,
    value: slot.slotText,
    disabled: !!slot.isBooked,
  })),
)

const availableSlotCount = computed(() => slotList.value.filter((item) => !item.isBooked).length)
const selectedSlot = computed(() => slotList.value.find((item) => item.slotText === formState.appointmentTime) || null)
const maxDuration = computed(() => {
  if (!selectedSlot.value) return 1
  return Math.max(1, Number(selectedSlot.value.maxDuration || 1))
})
const slotHintText = computed(() => {
  if (!selectedSlot.value) {
    return '灰色为已占用时段，学生不可预约；仅可选择老师设置的未来14天整点时段。'
  }
  return `灰色为已占用时段。当前所选起始时段最多可预约 ${maxDuration.value} 小时。`
})

const rules = {
  appointmentTime: [{ required: true, message: '请选择可预约时段' }],
  subject: [{ required: true, message: '请选择补习科目' }],
  region: [{ required: true, type: 'array', min: 2, message: '请选择授课地区' }],
  duration: [
    { required: true, message: '请输入补习时长' },
    {
      validator: (_, value) => {
        const numeric = Number(value)
        if (!Number.isInteger(numeric) || numeric <= 0) {
          return Promise.reject(new Error('补习时长需为正整数'))
        }
        if (numeric > maxDuration.value) {
          return Promise.reject(new Error(`当前时段最多可预约 ${maxDuration.value} 小时`))
        }
        return Promise.resolve()
      },
      trigger: 'change',
    },
  ],
  note: [{ max: 200, message: '备注最多 200 字' }],
}

async function loadRegions() {
  try {
    regionOptions.value = await getRegionOptionsApi()
  } catch {
    regionOptions.value = fallbackRegionOptions
  }
}

async function loadTeacherSlots() {
  slotsLoading.value = true
  try {
    slotList.value = await listTeacherSlotsApi({
      teacherId: Number(route.params.teacherId),
      requirementId: route.query.requirementId ? Number(route.query.requirementId) : undefined,
    })

    const selectedStillValid = slotOptions.value.some(
      (item) => item.value === formState.appointmentTime && !item.disabled,
    )
    if (!selectedStillValid) {
      formState.appointmentTime = undefined
    }
  } catch (error) {
    message.error(error?.message || '加载老师时段失败')
  } finally {
    slotsLoading.value = false
  }
}

async function handleSubmit() {
  if (!formState.appointmentTime) {
    message.warning('请选择可预约时段')
    return
  }
  if (Number(formState.duration) > maxDuration.value) {
    message.warning(`当前时段最多可预约 ${maxDuration.value} 小时`)
    return
  }

  submitting.value = true
  try {
    const created = await createAppointmentApi({
      studentId: authStore.user?.id,
      teacherId: Number(route.params.teacherId),
      requirementId: route.query.requirementId ? Number(route.query.requirementId) : undefined,
      appointmentTime: formState.appointmentTime,
      subject: formState.subject,
      region: formState.region,
      duration: Number(formState.duration),
      note: formState.note,
    })

    message.success('预约已创建，请完成支付')
    router.push({
      path: `/student/payment/${created.id}`,
      query: {
        amount: created.paymentAmount || 0,
        subject: created.subject || formState.subject,
        time: created.appointmentTime || formState.appointmentTime,
      },
    })
  } catch (error) {
    message.error(error?.message || '提交失败')
    await loadTeacherSlots()
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await loadRegions()
  await loadTeacherSlots()
})

watch(
  () => formState.appointmentTime,
  () => {
    if (!formState.appointmentTime) {
      formState.duration = 1
      return
    }
    if (Number(formState.duration) > maxDuration.value) {
      formState.duration = maxDuration.value
    }
    if (Number(formState.duration) <= 0) {
      formState.duration = 1
    }
  },
)
</script>

<style scoped>
.slot-hint {
  margin-bottom: 14px;
}
</style>
