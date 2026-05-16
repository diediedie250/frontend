<template>
  <div class="page-card">
    <h2 class="page-title">认证审核</h2>
    <div class="toolbar">
      <a-button @click="loadData" :loading="loading">刷新</a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      row-key="userId"
      :scroll="{ x: 1520 }"
      table-layout="fixed"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'avatar'">
          <SafeAvatar :src="record.avatarUrl" :name="record.name" :size="44" />
        </template>

        <template v-else-if="column.dataIndex === 'subjects'">
          <a-space wrap size="small">
            <a-tag v-for="(subject, index) in record.subjects || []" :key="`${record.userId}-subject-${index}`" color="blue">
              {{ subject }}
            </a-tag>
            <span v-if="!(record.subjects || []).length">-</span>
          </a-space>
        </template>

        <template v-else-if="column.dataIndex === 'credentials'">
          <a-space wrap size="small">
            <a-image
              v-for="(item, index) in (record.credentialUrls || []).slice(0, 4)"
              :key="`${record.userId}-credential-${index}`"
              :src="item"
              :fallback="IMAGE_PLACEHOLDER"
              width="52"
              height="52"
            />
            <span v-if="!(record.credentialUrls || []).length">-</span>
          </a-space>
        </template>

        <template v-else-if="column.dataIndex === 'verifyStatus'">
          <a-tag :color="statusColor(record.verifyStatus)">
            {{ statusText(record.verifyStatus) }}
          </a-tag>
        </template>

        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button
              type="primary"
              size="small"
              :disabled="record.verifyStatus === 'approved'"
              @click="approve(record)"
            >
              通过
            </a-button>
            <a-button
              danger
              size="small"
              :disabled="record.verifyStatus === 'approved'"
              @click="openReject(record)"
            >
              驳回
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="rejectVisible"
      title="填写驳回原因"
      @ok="submitReject"
      :confirm-loading="submittingReject"
      @cancel="rejectVisible = false"
    >
      <a-textarea v-model:value="rejectReason" :rows="3" :maxlength="120" show-count />
    </a-modal>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { handleTeacherVerifyApi, listTeacherVerifyApi } from '@/api/modules/admin'
import SafeAvatar from '@/components/SafeAvatar.vue'
import { IMAGE_PLACEHOLDER } from '@/utils/placeholder'

const loading = ref(false)
const list = ref([])
const rejectVisible = ref(false)
const rejectReason = ref('')
const submittingReject = ref(false)
const currentRecord = ref(null)

const columns = [
  { title: '老师ID', dataIndex: 'userId', width: 90, fixed: 'left' },
  { title: '姓名', dataIndex: 'name', width: 110 },
  { title: '手机号', dataIndex: 'phone', width: 140 },
  { title: '头像', dataIndex: 'avatar', width: 100 },
  { title: '学科', dataIndex: 'subjects', width: 240 },
  { title: '学生证', dataIndex: 'credentials', width: 250 },
  { title: '收费(元/小时)', dataIndex: 'fee', width: 130 },
  { title: '地区', dataIndex: 'regionText', width: 180, ellipsis: true },
  { title: '认证状态', dataIndex: 'verifyStatus', width: 120 },
  { title: '驳回原因', dataIndex: 'rejectReason', width: 220, ellipsis: true },
  { title: '操作', dataIndex: 'actions', width: 150, fixed: 'right' },
]

function statusColor(status) {
  if (status === 'approved') return 'success'
  if (status === 'rejected') return 'error'
  if (status === 'pending') return 'warning'
  return 'default'
}

function statusText(status) {
  const map = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回',
    draft: '草稿',
  }
  return map[status] || status
}

async function loadData() {
  loading.value = true
  try {
    list.value = await listTeacherVerifyApi()
  } finally {
    loading.value = false
  }
}

async function approve(record) {
  try {
    await handleTeacherVerifyApi({
      userId: record.userId,
      verifyStatus: 'approved',
      rejectReason: '',
    })
    message.success('审核通过')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

function openReject(record) {
  currentRecord.value = record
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
    await handleTeacherVerifyApi({
      userId: currentRecord.value.userId,
      verifyStatus: 'rejected',
      rejectReason: rejectReason.value.trim(),
    })
    message.success('已驳回认证申请')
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

<style scoped>
.toolbar {
  margin-bottom: 12px;
}
</style>
