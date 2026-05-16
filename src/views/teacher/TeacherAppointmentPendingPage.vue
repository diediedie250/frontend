<template>
  <div class="page-card">
    <h2 class="page-title">待处理预约</h2>
    <div class="toolbar">
      <a-button @click="loadList" :loading="loading">刷新</a-button>
    </div>

    <a-table :columns="columns" :data-source="list" row-key="id" :loading="loading">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag color="warning">待确认</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button type="primary" size="small" @click="agree(record)">同意</a-button>
            <a-button danger size="small" @click="openReject(record)">拒绝</a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="rejectVisible"
      title="拒绝预约"
      :confirm-loading="rejecting"
      @ok="submitReject"
      @cancel="rejectVisible = false"
    >
      <a-form layout="vertical">
        <a-form-item label="拒绝原因" required>
          <a-textarea v-model:value="rejectReason" :rows="3" :maxlength="120" show-count />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { listTeacherPendingAppointmentsApi, updateAppointmentStatusApi } from '@/api/modules/appointment'

const authStore = useAuthStore()
const loading = ref(false)
const list = ref([])

const rejectVisible = ref(false)
const rejecting = ref(false)
const rejectReason = ref('')
const currentRejectItem = ref(null)

const columns = [
  { title: '预约ID', dataIndex: 'id', width: 120 },
  { title: '学生ID', dataIndex: 'studentId', width: 120 },
  { title: '科目', dataIndex: 'subject' },
  { title: '预约时间', dataIndex: 'appointmentTime' },
  { title: '时长(小时)', dataIndex: 'duration', width: 120 },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '备注', dataIndex: 'note' },
  { title: '操作', dataIndex: 'actions', width: 140 },
]

async function loadList() {
  loading.value = true
  try {
    list.value = await listTeacherPendingAppointmentsApi(authStore.user?.id)
  } finally {
    loading.value = false
  }
}

async function agree(record) {
  try {
    await updateAppointmentStatusApi({
      id: record.id,
      status: 'confirmed',
      requirementId: record.requirementId,
    })
    message.success('已同意预约，排课记录已生成')
    await loadList()
  } catch (error) {
    message.error(error?.message || '处理失败')
  }
}

function openReject(record) {
  currentRejectItem.value = record
  rejectReason.value = ''
  rejectVisible.value = true
}

async function submitReject() {
  if (!rejectReason.value.trim()) {
    message.warning('请填写拒绝原因')
    return
  }
  rejecting.value = true
  try {
    await updateAppointmentStatusApi({
      id: currentRejectItem.value.id,
      status: 'rejected',
      requirementId: currentRejectItem.value.requirementId,
      rejectReason: rejectReason.value.trim(),
    })
    message.success('已拒绝预约')
    rejectVisible.value = false
    await loadList()
  } catch (error) {
    message.error(error?.message || '操作失败')
  } finally {
    rejecting.value = false
  }
}

onMounted(loadList)
</script>
