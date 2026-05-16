<template>
  <div class="page-card">
    <h2 class="page-title">提现审核</h2>
    <div class="toolbar">
      <a-select v-model:value="query.status" style="width: 180px" allow-clear placeholder="按状态筛选">
        <a-select-option value="pending">待审核</a-select-option>
        <a-select-option value="approved">已通过</a-select-option>
        <a-select-option value="rejected">已驳回</a-select-option>
      </a-select>
      <a-button type="primary" @click="loadData" :loading="loading">查询</a-button>
      <a-button @click="reset">重置</a-button>
    </div>

    <a-table :columns="columns" :data-source="list" row-key="id" :loading="loading" :pagination="{ pageSize: 10 }">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button size="small" type="primary" :disabled="record.status !== 'pending'" @click="approve(record)">
              通过
            </a-button>
            <a-button size="small" danger :disabled="record.status !== 'pending'" @click="openReject(record)">
              驳回
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="rejectVisible"
      title="填写驳回原因"
      :confirm-loading="submittingReject"
      @ok="submitReject"
      @cancel="rejectVisible = false"
    >
      <a-textarea v-model:value="rejectReason" :rows="3" :maxlength="120" show-count />
    </a-modal>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { listAdminWithdrawsApi, reviewAdminWithdrawApi } from '@/api/modules/admin'

const loading = ref(false)
const list = ref([])
const query = reactive({
  status: undefined,
})
const rejectVisible = ref(false)
const rejectReason = ref('')
const current = ref(null)
const submittingReject = ref(false)

const columns = [
  { title: '申请ID', dataIndex: 'id', width: 100 },
  { title: '老师ID', dataIndex: 'teacherId', width: 100 },
  { title: '老师账号', dataIndex: 'teacherAccount', width: 180 },
  { title: '金额', dataIndex: 'amount', width: 120 },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '备注', dataIndex: 'note', ellipsis: true },
  { title: '驳回原因', dataIndex: 'rejectReason', ellipsis: true },
  { title: '申请时间', dataIndex: 'createdAt', width: 180 },
  { title: '操作', dataIndex: 'actions', width: 140 },
]

function statusText(status) {
  const map = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回',
  }
  return map[status] || status
}

function statusColor(status) {
  if (status === 'approved') return 'success'
  if (status === 'rejected') return 'error'
  return 'processing'
}

async function loadData() {
  loading.value = true
  try {
    list.value = await listAdminWithdrawsApi({ ...query })
  } finally {
    loading.value = false
  }
}

function reset() {
  query.status = undefined
  loadData()
}

async function approve(record) {
  try {
    await reviewAdminWithdrawApi({ id: record.id, status: 'approved' })
    message.success('提现申请已通过')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

function openReject(record) {
  current.value = record
  rejectReason.value = ''
  rejectVisible.value = true
}

async function submitReject() {
  if (!rejectReason.value.trim()) {
    message.warning('请填写驳回原因')
    return
  }
  submittingReject.value = true
  try {
    await reviewAdminWithdrawApi({
      id: current.value.id,
      status: 'rejected',
      reason: rejectReason.value.trim(),
    })
    message.success('提现申请已驳回')
    rejectVisible.value = false
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  } finally {
    submittingReject.value = false
  }
}

onMounted(loadData)
</script>
