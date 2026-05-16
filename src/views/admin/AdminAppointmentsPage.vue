<template>
  <div class="page-card">
    <h2 class="page-title">预约排课管理</h2>
    <div class="toolbar">
      <a-button @click="loadData" :loading="loading">刷新</a-button>
    </div>

    <a-table :columns="columns" :data-source="list" :loading="loading" row-key="id">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'paymentStatus'">
          <a-tag :color="paymentColor(record.paymentStatus)">{{ paymentText(record.paymentStatus) }}</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button size="small" danger @click="cancel(record)">处理异常</a-button>
            <a-button size="small" @click="complete(record)" :disabled="record.status !== 'confirmed'">
              标记完成
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { listAdminAppointmentsApi } from '@/api/modules/admin'
import { updateAppointmentStatusApi } from '@/api/modules/appointment'

const loading = ref(false)
const list = ref([])

const columns = [
  { title: '预约ID', dataIndex: 'id', width: 100 },
  { title: '学生ID', dataIndex: 'studentId', width: 100 },
  { title: '老师ID', dataIndex: 'teacherId', width: 100 },
  { title: '科目', dataIndex: 'subject', width: 120 },
  { title: '预约时间', dataIndex: 'appointmentTime' },
  { title: '支付状态', dataIndex: 'paymentStatus', width: 120 },
  { title: '状态', dataIndex: 'status', width: 150 },
  { title: '备注', dataIndex: 'note', ellipsis: true },
  { title: '操作', dataIndex: 'actions', width: 180 },
]

function statusText(status) {
  const map = {
    pending_payment: '待支付',
    pending: '待处理',
    confirmed: '已确认',
    completed: '已完成',
    rejected: '已拒绝',
    cancelled: '已取消',
    cancel_requested_student: '学生申请取消',
    cancel_requested_teacher: '老师申请取消',
  }
  return map[status] || status || '-'
}

function statusColor(status) {
  if (status === 'pending_payment') return 'warning'
  if (status === 'completed') return 'success'
  if (status === 'confirmed') return 'processing'
  if (status === 'cancelled') return 'default'
  if (status === 'rejected') return 'error'
  return 'warning'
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

async function loadData() {
  loading.value = true
  try {
    list.value = await listAdminAppointmentsApi()
  } finally {
    loading.value = false
  }
}

async function cancel(record) {
  try {
    await updateAppointmentStatusApi({ id: record.id, status: 'cancelled' })
    message.success('已处理为取消状态')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

async function complete(record) {
  try {
    await updateAppointmentStatusApi({ id: record.id, status: 'completed' })
    message.success('已标记为完成')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

onMounted(loadData)
</script>
