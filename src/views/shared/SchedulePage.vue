<template>
  <div class="page-card">
    <h2 class="page-title">{{ roleLabel }}排课管理</h2>
    <div class="toolbar">
      <a-button @click="loadList" :loading="loading">刷新</a-button>
    </div>

    <a-table :columns="columns" :data-source="tableList" row-key="id" :loading="loading">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'paymentStatus'">
          <a-tag :color="paymentColor(record.paymentStatus)">
            {{ paymentText(record.paymentStatus) }}
          </a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button
              v-if="roleView === ROLES.STUDENT && record.status === 'pending_payment'"
              type="primary"
              size="small"
              @click="toPay(record)"
            >
              去支付
            </a-button>

            <a-button v-if="record.status === 'confirmed'" size="small" @click="requestCancel(record)">
              申请取消
            </a-button>

            <a-button v-if="canConfirmCancel(record)" danger size="small" @click="confirmCancel(record)">
              确认取消
            </a-button>

            <a-button
              v-if="record.status === 'confirmed' && roleView === ROLES.TEACHER"
              type="primary"
              size="small"
              @click="completeLesson(record)"
            >
              完成授课
            </a-button>

            <a-button v-if="canEvaluate(record)" size="small" @click="toEvaluate(record)">
              去评价
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { ROLES } from '@/constants/roles'
import { listSchedulesApi, updateAppointmentStatusApi } from '@/api/modules/appointment'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const tableList = ref([])
const roleView = computed(() => route.meta.roleView || authStore.role)
const isStudentView = computed(() => roleView.value === ROLES.STUDENT)

const roleLabel = computed(() => (isStudentView.value ? '学生' : '老师'))

const columns = computed(() => {
  const counterpartKey = isStudentView.value ? 'teacherId' : 'studentId'
  const counterpartTitle = isStudentView.value ? '老师ID' : '学生ID'
  return [
    { title: '预约ID', dataIndex: 'id', width: 110 },
    { title: counterpartTitle, dataIndex: counterpartKey, width: 110 },
    { title: '科目', dataIndex: 'subject', width: 120 },
    { title: '预约时间', dataIndex: 'appointmentTime' },
    { title: '时长(小时)', dataIndex: 'duration', width: 110 },
    { title: '状态', dataIndex: 'status', width: 170 },
    { title: '支付状态', dataIndex: 'paymentStatus', width: 110 },
    { title: '备注', dataIndex: 'note' },
    { title: '操作', dataIndex: 'actions', width: 260 },
  ]
})

function statusText(status) {
  if (isStudentView.value) {
    const studentMap = {
      pending_payment: '待支付',
      pending: '未授课（待老师确认）',
      confirmed: '未授课（待授课）',
      completed: '已授课',
      cancelled: '已取消',
      rejected: '已拒绝',
      cancel_requested_student: '取消申请中（待老师确认）',
      cancel_requested_teacher: '老师申请取消（待你确认）',
    }
    return studentMap[status] || status || '-'
  }

  const teacherMap = {
    pending_payment: '待学生支付',
    pending: '待确认',
    confirmed: '待授课',
    completed: '已授课',
    cancelled: '已取消',
    rejected: '已拒绝',
    cancel_requested_student: '学生申请取消（待你确认）',
    cancel_requested_teacher: '取消申请中（待学生确认）',
  }
  return teacherMap[status] || status || '-'
}

function statusColor(status) {
  const map = {
    pending_payment: 'warning',
    pending: 'processing',
    confirmed: 'processing',
    completed: 'success',
    cancelled: 'default',
    rejected: 'error',
    cancel_requested_student: 'warning',
    cancel_requested_teacher: 'warning',
  }
  return map[status] || 'default'
}

function paymentText(status) {
  const map = {
    unpaid: '未支付',
    paid: '已支付',
    refunded: '已退款',
  }
  return map[status] || status || '-'
}

function paymentColor(status) {
  if (status === 'paid') return 'success'
  if (status === 'refunded') return 'default'
  return 'warning'
}

function canConfirmCancel(record) {
  return (
    (record.status === 'cancel_requested_student' && roleView.value === ROLES.TEACHER) ||
    (record.status === 'cancel_requested_teacher' && roleView.value === ROLES.STUDENT)
  )
}

function canEvaluate(record) {
  return roleView.value === ROLES.STUDENT && record.status === 'completed' && record.paymentStatus === 'paid'
}

function toPay(record) {
  router.push({
    path: `/student/payment/${record.id}`,
    query: {
      amount: record.paymentAmount || 0,
      subject: record.subject,
      time: record.appointmentTime,
    },
  })
}

async function loadList() {
  loading.value = true
  try {
    const res = await listSchedulesApi({
      role: roleView.value,
      userId: authStore.user?.id,
    })
    const list = Array.isArray(res) ? res : []
    tableList.value = [...list].sort((a, b) => Number(b.id) - Number(a.id))
  } finally {
    loading.value = false
  }
}

async function requestCancel(record) {
  try {
    const targetStatus = roleView.value === ROLES.STUDENT ? 'cancel_requested_student' : 'cancel_requested_teacher'
    await updateAppointmentStatusApi({
      id: record.id,
      status: targetStatus,
    })
    message.success('取消申请已发送，等待对方确认')
    await loadList()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

async function confirmCancel(record) {
  try {
    await updateAppointmentStatusApi({
      id: record.id,
      status: 'cancelled',
    })
    message.success('已确认取消')
    await loadList()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

async function completeLesson(record) {
  try {
    await updateAppointmentStatusApi({
      id: record.id,
      status: 'completed',
    })
    message.success('授课状态已更新为已完成')
    await loadList()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

function toEvaluate(record) {
  router.push(`/evaluation/add/${record.teacherId}/${record.id}`)
}

onMounted(loadList)
</script>

<style scoped>
.toolbar {
  margin-bottom: 12px;
}
</style>
