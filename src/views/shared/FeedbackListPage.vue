<template>
  <div class="page-card">
    <h2 class="page-title">我的反馈</h2>
    <div class="toolbar">
      <a-button @click="loadData" :loading="loading">刷新</a-button>
    </div>

    <a-table :columns="columns" :data-source="list" row-key="id" :loading="loading" :scroll="{ x: 960 }">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag :color="statusColor(record.status)">
            {{ statusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-button type="link" @click="openDetail(record)">查看详情</a-button>
        </template>
      </template>
    </a-table>

    <a-drawer v-model:open="detailVisible" title="反馈详情" width="460">
      <template v-if="current">
        <p>类型：{{ current.type }}</p>
        <p>状态：{{ statusText(current.status) }}</p>
        <p>内容：{{ current.content }}</p>
        <p>截图：</p>
        <a-image-preview-group>
          <a-space wrap>
            <a-image
              v-for="(url, index) in (current.screenshotUrls || []).slice(0, 6)"
              :key="`${current.id}-${index}`"
              :src="url"
              :fallback="IMAGE_PLACEHOLDER"
              width="72"
              height="72"
            />
            <span v-if="!(current.screenshotUrls || []).length">无</span>
          </a-space>
        </a-image-preview-group>
        <p>管理员回复：{{ current.adminReply || '暂无回复' }}</p>
        <p>提交时间：{{ current.createdAt }}</p>
      </template>
    </a-drawer>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listFeedbackApi } from '@/api/modules/feedback'
import { IMAGE_PLACEHOLDER } from '@/utils/placeholder'

const authStore = useAuthStore()
const loading = ref(false)
const list = ref([])
const detailVisible = ref(false)
const current = ref(null)

const columns = [
  { title: '反馈ID', dataIndex: 'id', width: 110 },
  { title: '问题类型', dataIndex: 'type', width: 120 },
  { title: '反馈内容', dataIndex: 'content', ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '管理员回复', dataIndex: 'adminReply', ellipsis: true },
  { title: '操作', dataIndex: 'actions', width: 100 },
]

function statusText(status) {
  if (status === 'pending') return '待处理'
  if (status === 'done') return '已处理'
  if (status === '待处理' || status === '已处理') return status
  return status || '-'
}

function statusColor(status) {
  if (status === 'done' || status === '已处理') return 'success'
  return 'processing'
}

async function loadData() {
  loading.value = true
  try {
    list.value = await listFeedbackApi({ userId: authStore.user?.id })
  } finally {
    loading.value = false
  }
}

function openDetail(record) {
  current.value = record
  detailVisible.value = true
}

onMounted(loadData)
</script>
