<template>
  <div class="page-card">
    <h2 class="page-title">系统推荐需求</h2>

    <div class="toolbar">
      <a-input v-model:value="cityFilter" placeholder="按城市筛选" style="width: 220px" />
      <a-button @click="loadData" :loading="loading">刷新</a-button>
    </div>

    <a-table :columns="columns" :data-source="list" row-key="requirementId" :loading="loading">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'matchScore'">
          <a-tag color="blue">{{ record.matchScore }}%</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button type="primary" size="small" :disabled="record.status === '已匹配'" @click="accept(record)">接单</a-button>
            <a-button size="small" danger :disabled="record.status === '已匹配'" @click="reject(record)">拒绝</a-button>
          </a-space>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { getTeacherMatchListApi } from '@/api/modules/match'
import { updateRequirementApi } from '@/api/modules/student'

const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const list = ref([])
const cityFilter = ref('')

const columns = [
  { title: '需求摘要', dataIndex: 'summary' },
  { title: '地区', dataIndex: 'regionText', width: 180 },
  { title: '预算(元/小时)', dataIndex: 'budget' },
  { title: '补习时间', dataIndex: 'timeText' },
  { title: '匹配度', dataIndex: 'matchScore', width: 120 },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '操作', dataIndex: 'actions', width: 140 },
]

function statusText(status) {
  if (status === '待匹配') return '待匹配'
  if (status === '匹配中') return '匹配中'
  if (status === '已匹配') return '已匹配'
  return status || '-'
}

function statusColor(status) {
  if (status === '已匹配') return 'success'
  if (status === '匹配中') return 'processing'
  return 'default'
}

async function loadData() {
  loading.value = true
  try {
    list.value = await getTeacherMatchListApi(authStore.user?.id, { city: cityFilter.value.trim() })
  } finally {
    loading.value = false
  }
}

async function accept(record) {
  try {
    await updateRequirementApi({ id: record.requirementId, status: '已匹配' })
    message.success('接单成功，已进入预约流程')
    router.push('/teacher/appointment/pending')
    await loadData()
  } catch (error) {
    message.error(error?.message || '接单失败')
  }
}

async function reject(record) {
  try {
    await updateRequirementApi({ id: record.requirementId, status: '匹配中' })
    message.success('已拒绝该需求')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

onMounted(loadData)
</script>
