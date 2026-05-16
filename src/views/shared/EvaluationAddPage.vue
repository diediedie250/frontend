<template>
  <div class="page-card">
    <h2 class="page-title">发表评价</h2>
    <a-form layout="vertical" :model="formState" :rules="rules" @finish="handleSubmit">
      <a-form-item label="星级评分" name="score">
        <a-rate v-model:value="formState.score" />
      </a-form-item>

      <a-form-item label="标签" name="tags">
        <a-select
          v-model:value="formState.tags"
          mode="multiple"
          :options="evaluationTagOptions"
          placeholder="请选择评价标签"
        />
      </a-form-item>

      <a-form-item label="文字评语" name="comment">
        <a-textarea
          v-model:value="formState.comment"
          :rows="4"
          :maxlength="300"
          show-count
          placeholder="请描述你的授课体验"
        />
      </a-form-item>

      <a-form-item>
        <a-space>
          <a-button type="primary" html-type="submit" :loading="submitting || validating" :disabled="!canEvaluateNow">
            提交评价
          </a-button>
          <a-button @click="router.back()">返回</a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { ROLES } from '@/constants/roles'
import { evaluationTagOptions } from '@/constants/options'
import { createEvaluationApi } from '@/api/modules/evaluation'
import { listSchedulesApi } from '@/api/modules/appointment'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const submitting = ref(false)
const validating = ref(false)
const appointment = ref(null)

const teacherId = computed(() => Number(route.params.teacherId || 0))
const appointmentId = computed(() => Number(route.params.appointmentId || 0))
const canEvaluateNow = computed(() => {
  const item = appointment.value
  return !!item && item.status === 'completed' && item.paymentStatus === 'paid' && Number(item.teacherId) === teacherId.value
})

const formState = reactive({
  score: 5,
  tags: [],
  comment: '',
})

const rules = {
  score: [{ required: true, message: '请选择评分' }],
  comment: [
    { required: true, message: '请填写评语', trigger: 'blur' },
    { min: 5, message: '评语至少 5 个字', trigger: 'blur' },
    { max: 300, message: '评语最多 300 字', trigger: 'blur' },
  ],
}

async function ensureEvaluableAppointment() {
  if (authStore.role !== ROLES.STUDENT) {
    message.warning('仅学生可提交评价')
    router.replace('/login')
    return false
  }
  if (!teacherId.value || !appointmentId.value) {
    message.warning('评价参数错误')
    router.replace('/student/schedule')
    return false
  }

  validating.value = true
  try {
    const list = await listSchedulesApi({
      role: ROLES.STUDENT,
      userId: authStore.user?.id,
    })
    const target = (Array.isArray(list) ? list : []).find((item) => Number(item.id) === appointmentId.value)

    if (!target) {
      message.warning('预约不存在或无权限访问')
      router.replace('/student/schedule')
      return false
    }

    appointment.value = target

    if (Number(target.teacherId) !== teacherId.value) {
      message.warning('老师信息与预约不匹配')
      router.replace('/student/schedule')
      return false
    }

    if (target.status !== 'completed' || target.paymentStatus !== 'paid') {
      message.warning('仅已授课且已支付的预约可评价')
      router.replace('/student/schedule')
      return false
    }

    return true
  } catch (error) {
    message.error(error?.message || '预约状态校验失败')
    router.replace('/student/schedule')
    return false
  } finally {
    validating.value = false
  }
}

async function handleSubmit() {
  const ok = await ensureEvaluableAppointment()
  if (!ok) return

  submitting.value = true
  try {
    await createEvaluationApi({
      teacherId: teacherId.value,
      appointmentId: appointmentId.value,
      studentId: authStore.user?.id,
      score: formState.score,
      tags: formState.tags,
      comment: formState.comment,
    })
    message.success('评价提交成功')
    router.push('/student/schedule')
  } catch (error) {
    message.error(error?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  ensureEvaluableAppointment()
})
</script>
