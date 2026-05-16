<template>
  <div class="page-card">
    <h2 class="page-title">需求管理</h2>
    <div class="toolbar">
      <a-button @click="loadData" :loading="loading">刷新</a-button>
    </div>

    <a-table :columns="columns" :data-source="list" :loading="loading" row-key="id">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'subjects'">
          {{ (record.subjects || []).join(' / ') }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button size="small" @click="markException(record)">标记异常</a-button>
            <a-button size="small" type="primary" ghost @click="restore(record)">恢复正常</a-button>
          </a-space>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { listAdminRequirementsApi } from '@/api/modules/admin'
import { updateRequirementApi } from '@/api/modules/student'

const loading = ref(false)
const list = ref([])

const columns = [
  { title: '需求ID', dataIndex: 'id', width: 100 },
  { title: '学生ID', dataIndex: 'userId', width: 100 },
  { title: '科目', dataIndex: 'subjects' },
  { title: '年级', dataIndex: 'grade', width: 120 },
  { title: '预算上限', dataIndex: 'budgetMax', width: 120 },
  { title: '补习时间', dataIndex: 'tutoringTime' },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '操作', dataIndex: 'actions', width: 180 },
]

function statusText(status) {
  if (status === '待匹配') return '待匹配'
  if (status === '匹配中') return '匹配中'
  if (status === '已匹配') return '已匹配'
  if (status === '异常') return '异常'
  return status || '-'
}

function statusColor(status) {
  if (status === '已匹配') return 'success'
  if (status === '异常') return 'error'
  if (status === '匹配中') return 'processing'
  return 'default'
}

async function loadData() {
  loading.value = true
  try {
    list.value = await listAdminRequirementsApi()
  } finally {
    loading.value = false
  }
}

async function markException(record) {
  try {
    await updateRequirementApi({ id: record.id, status: '异常' })
    message.success('已标记为异常记录')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

async function restore(record) {
  try {
    await updateRequirementApi({ id: record.id, status: '匹配中' })
    message.success('已恢复为匹配中')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

onMounted(loadData)
</script>
