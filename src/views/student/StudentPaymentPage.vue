<template>
  <div class="page-card">
    <h2 class="page-title">模拟支付</h2>
    <a-descriptions bordered :column="1" size="middle">
      <a-descriptions-item label="预约ID">{{ appointmentId }}</a-descriptions-item>
      <a-descriptions-item label="科目">{{ route.query.subject || '-' }}</a-descriptions-item>
      <a-descriptions-item label="预约时间">{{ route.query.time || '-' }}</a-descriptions-item>
      <a-descriptions-item label="支付金额">¥ {{ amountText }}</a-descriptions-item>
    </a-descriptions>

    <div class="actions">
      <a-space>
        <a-button type="primary" :loading="paying" @click="payNow">确认支付</a-button>
        <a-button @click="router.push('/student/schedule')">稍后支付</a-button>
      </a-space>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { payAppointmentApi } from '@/api/modules/appointment'

const route = useRoute()
const router = useRouter()
const paying = ref(false)
const appointmentId = Number(route.params.appointmentId)
const amountText = computed(() => Number(route.query.amount || 0).toFixed(2))

async function payNow() {
  if (!appointmentId) {
    message.error('预约ID无效')
    return
  }
  paying.value = true
  try {
    await payAppointmentApi({ appointmentId })
    message.success('支付成功，预约已生效')
    router.push('/student/schedule')
  } catch (error) {
    message.error(error?.message || '支付失败')
  } finally {
    paying.value = false
  }
}
</script>

<style scoped>
.actions {
  margin-top: 16px;
}
</style>
