<template>
  <div class="page-card">
    <h2 class="page-title">用户管理</h2>
    <div class="toolbar">
      <a-select v-model:value="query.role" placeholder="按角色筛选" style="width: 160px" allow-clear>
        <a-select-option value="student">学生</a-select-option>
        <a-select-option value="teacher">老师</a-select-option>
        <a-select-option value="admin">管理员</a-select-option>
      </a-select>
      <a-select v-model:value="query.status" placeholder="按状态筛选" style="width: 160px" allow-clear>
        <a-select-option value="enabled">启用</a-select-option>
        <a-select-option value="disabled">禁用</a-select-option>
      </a-select>
      <a-button type="primary" @click="loadData" :loading="loading">查询</a-button>
      <a-button @click="reset">重置</a-button>
    </div>

    <a-table :columns="columns" :data-source="list" row-key="id" :loading="loading">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <a-tag :color="record.status === 'enabled' ? 'success' : 'error'">
            {{ record.status === 'enabled' ? '启用' : '禁用' }}
          </a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'role'">
          {{ roleText(record.role) }}
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-button size="small" :danger="record.status === 'enabled'" @click="toggleStatus(record)">
            {{ record.status === 'enabled' ? '禁用' : '启用' }}
          </a-button>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { listAdminUsersApi, updateAdminUserStatusApi } from '@/api/modules/admin'

const loading = ref(false)
const list = ref([])

const query = reactive({
  role: undefined,
  status: undefined,
})

const columns = [
  { title: '用户ID', dataIndex: 'id', width: 120 },
  { title: '账号', dataIndex: 'account' },
  { title: '角色', dataIndex: 'role', width: 120 },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '操作', dataIndex: 'actions', width: 120 },
]

function roleText(role) {
  if (role === 'student') return '学生'
  if (role === 'teacher') return '老师'
  if (role === 'admin') return '管理员'
  return role || '-'
}

async function loadData() {
  loading.value = true
  try {
    list.value = await listAdminUsersApi({ ...query })
  } finally {
    loading.value = false
  }
}

async function toggleStatus(record) {
  const target = record.status === 'enabled' ? 'disabled' : 'enabled'
  try {
    await updateAdminUserStatusApi({
      userId: record.id,
      status: target,
    })
    message.success('用户状态更新成功')
    await loadData()
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

function reset() {
  query.role = undefined
  query.status = undefined
  loadData()
}

onMounted(loadData)
</script>
