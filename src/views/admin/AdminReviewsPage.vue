<template>
  <div class="page-card">
    <h2 class="page-title">评价与反馈处理</h2>

    <a-tabs v-model:active-key="activeTab">
      <a-tab-pane key="reviews" tab="评价管理">
        <div class="toolbar">
          <a-button @click="loadReviews" :loading="reviewLoading">刷新评价</a-button>
        </div>

        <a-table
          :columns="reviewColumns"
          :data-source="reviews"
          row-key="id"
          :loading="reviewLoading"
          :scroll="{ x: 1100 }"
          table-layout="fixed"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'tags'">
              <a-space wrap size="small">
                <a-tag v-for="(tag, index) in record.tags || []" :key="`${record.id}-tag-${index}`">{{ tag }}</a-tag>
                <span v-if="!(record.tags || []).length">-</span>
              </a-space>
            </template>

            <template v-else-if="column.dataIndex === 'actions'">
              <a-popconfirm title="确认删除该评价？" @confirm="removeReview(record.id)">
                <a-button type="link" danger>删除违规评价</a-button>
              </a-popconfirm>
            </template>
          </template>
        </a-table>
      </a-tab-pane>

      <a-tab-pane key="feedbacks" tab="反馈处理">
        <div class="toolbar">
          <a-button @click="loadFeedbacks" :loading="feedbackLoading">刷新反馈</a-button>
        </div>

        <a-table
          :columns="feedbackColumns"
          :data-source="feedbacks"
          row-key="id"
          :loading="feedbackLoading"
          :scroll="{ x: 1400 }"
          table-layout="fixed"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <a-tag :color="feedbackStatusColor(record.status)">
                {{ feedbackStatusText(record.status) }}
              </a-tag>
            </template>

            <template v-else-if="column.dataIndex === 'screenshots'">
              <a-image-preview-group>
                <a-space wrap size="small">
                  <a-image
                    v-for="(url, index) in (record.screenshotUrls || []).slice(0, 4)"
                    :key="`${record.id}-screenshot-${index}`"
                    :src="url"
                    :fallback="IMAGE_PLACEHOLDER"
                    width="56"
                    height="56"
                  />
                  <span v-if="!(record.screenshotUrls || []).length">-</span>
                </a-space>
              </a-image-preview-group>
            </template>

            <template v-else-if="column.dataIndex === 'actions'">
              <a-button type="link" @click="openReply(record)">处理并回复</a-button>
            </template>
          </template>
        </a-table>
      </a-tab-pane>
    </a-tabs>

    <a-modal
      v-model:open="replyVisible"
      title="反馈处理回复"
      @ok="submitReply"
      :confirm-loading="replySubmitting"
      @cancel="replyVisible = false"
    >
      <a-textarea v-model:value="replyText" :rows="4" :maxlength="200" show-count />
    </a-modal>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { IMAGE_PLACEHOLDER } from '@/utils/placeholder'
import {
  deleteAdminReviewApi,
  listAdminFeedbacksApi,
  listAdminReviewsApi,
  replyAdminFeedbackApi,
} from '@/api/modules/admin'

const activeTab = ref('reviews')
const reviewLoading = ref(false)
const feedbackLoading = ref(false)
const reviews = ref([])
const feedbacks = ref([])

const replyVisible = ref(false)
const replySubmitting = ref(false)
const replyText = ref('')
const currentFeedback = ref(null)

const reviewColumns = [
  { title: '评价ID', dataIndex: 'id', width: 90, fixed: 'left' },
  { title: '老师ID', dataIndex: 'teacherId', width: 90 },
  { title: '学生ID', dataIndex: 'studentId', width: 90 },
  { title: '评分', dataIndex: 'score', width: 80 },
  { title: '标签', dataIndex: 'tags', width: 220 },
  { title: '评语', dataIndex: 'comment', width: 360, ellipsis: true },
  { title: '操作', dataIndex: 'actions', width: 140, fixed: 'right' },
]

const feedbackColumns = [
  { title: '反馈ID', dataIndex: 'id', width: 90, fixed: 'left' },
  { title: '用户ID', dataIndex: 'userId', width: 90 },
  { title: '类型', dataIndex: 'type', width: 120 },
  { title: '内容', dataIndex: 'content', width: 320, ellipsis: true },
  { title: '截图', dataIndex: 'screenshots', width: 250 },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '管理员回复', dataIndex: 'adminReply', width: 260, ellipsis: true },
  { title: '操作', dataIndex: 'actions', width: 130, fixed: 'right' },
]

function feedbackStatusText(status) {
  if (status === 'pending') return '待处理'
  if (status === 'done') return '已处理'
  return status || '-'
}

function feedbackStatusColor(status) {
  if (status === 'done' || status === '已处理') return 'success'
  return 'processing'
}

async function loadReviews() {
  reviewLoading.value = true
  try {
    reviews.value = await listAdminReviewsApi()
  } finally {
    reviewLoading.value = false
  }
}

async function loadFeedbacks() {
  feedbackLoading.value = true
  try {
    feedbacks.value = await listAdminFeedbacksApi()
  } finally {
    feedbackLoading.value = false
  }
}

async function removeReview(id) {
  try {
    await deleteAdminReviewApi(id)
    message.success('评价已删除')
    await loadReviews()
  } catch (error) {
    message.error(error?.message || '删除失败')
  }
}

function openReply(record) {
  currentFeedback.value = record
  replyText.value = record.adminReply || ''
  replyVisible.value = true
}

async function submitReply() {
  if (!replyText.value.trim()) {
    message.warning('请填写处理回复')
    return
  }
  replySubmitting.value = true
  try {
    await replyAdminFeedbackApi({
      id: currentFeedback.value.id,
      adminReply: replyText.value.trim(),
    })
    message.success('反馈处理完成')
    replyVisible.value = false
    await loadFeedbacks()
  } catch (error) {
    message.error(error?.message || '处理失败')
  } finally {
    replySubmitting.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadReviews(), loadFeedbacks()])
})
</script>

<style scoped>
.toolbar {
  margin-bottom: 12px;
}
</style>
