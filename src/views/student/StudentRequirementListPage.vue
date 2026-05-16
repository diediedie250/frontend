<template>
  <div class="page-card">
    <h2 class="page-title">我的需求</h2>

    <div class="toolbar">
      <a-button type="primary" @click="router.push('/student/requirement/add')">新建需求</a-button>
      <a-button @click="loadList" :loading="loading">刷新</a-button>
    </div>

    <a-table :data-source="list" :columns="columns" :loading="loading" row-key="id" :pagination="{ pageSize: 8 }">
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'subjects'">
          {{ (record.subjects || []).join(' / ') }}
        </template>
        <template v-else-if="column.dataIndex === 'budget'">
          {{ budgetText(record) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-else-if="column.dataIndex === 'schoolPreference'">
          {{ schoolPreferenceText(record.schoolPreference || record.school_preference) }}
        </template>
        <template v-else-if="column.dataIndex === 'actions'">
          <a-space>
            <a-button type="link" @click="openEdit(record)">编辑</a-button>
            <a-popconfirm title="确认删除该需求？" @confirm="onDelete(record.id)">
              <a-button type="link" danger>删除</a-button>
            </a-popconfirm>
            <a-button type="link" @click="viewMatches(record.id)">查看匹配</a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="editVisible"
      title="编辑需求"
      :confirm-loading="saving"
      @ok="submitEdit"
      @cancel="editVisible = false"
      width="760px"
    >
      <a-form ref="editFormRef" layout="vertical" :model="editState" :rules="rules">
        <a-form-item label="补习科目" name="subjects">
          <a-select v-model:value="editState.subjects" mode="multiple" :options="subjectOptions" />
        </a-form-item>
        <a-row :gutter="[16, 0]">
          <a-col :xs="24" :md="12">
            <a-form-item label="年级" name="grade">
              <a-select v-model:value="editState.grade" :options="gradeOptions" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12">
            <a-form-item label="院校偏好" name="schoolPreference">
              <a-select v-model:value="editState.schoolPreference" :options="schoolPreferenceOptions" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="[16, 0]">
          <a-col :xs="24" :md="8">
            <a-form-item label="地区" name="region">
              <a-cascader v-model:value="editState.region" :options="regionOptions" />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="8">
            <a-form-item label="预算" name="budget">
              <a-input-number v-model:value="editState.budget" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="需求描述" name="description">
          <a-textarea v-model:value="editState.description" :rows="3" :maxlength="400" show-count />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { gradeOptions, schoolPreferenceOptions, subjectOptions } from '@/constants/options'
import { fallbackRegionOptions } from '@/constants/regions'
import { getRegionOptionsApi } from '@/api/modules/meta'
import { deleteRequirementApi, listRequirementsApi, updateRequirementApi } from '@/api/modules/student'
import { nonNegativeNumberValidator } from '@/utils/validators'

const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const list = ref([])
const timerId = ref(null)
const editVisible = ref(false)
const saving = ref(false)
const editFormRef = ref()
const regionOptions = ref(fallbackRegionOptions)

const editState = reactive({
  id: undefined,
  subjects: [],
  grade: undefined,
  schoolPreference: 'any',
  region: [],
  budget: 0,
  description: '',
})

const rules = {
  subjects: [{ required: true, type: 'array', min: 1, message: '请选择科目' }],
  grade: [{ required: true, message: '请选择年级' }],
  region: [{ required: true, type: 'array', min: 2, message: '请选择地区' }],
  budget: [{ validator: nonNegativeNumberValidator, trigger: 'change' }],
}

const columns = [
  { title: '科目', dataIndex: 'subjects' },
  { title: '年级', dataIndex: 'grade' },
  { title: '院校偏好', dataIndex: 'schoolPreference' },
  { title: '地区', dataIndex: 'regionText' },
  { title: '预算', dataIndex: 'budget' },
  { title: '补习时间', dataIndex: 'tutoringTime' },
  { title: '状态', dataIndex: 'status' },
  { title: '操作', dataIndex: 'actions', width: 240 },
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

function schoolPreferenceText(value) {
  if (value === '985_211') return '985/211'
  if (value === 'shuangfei') return '双非'
  return '不限'
}

function budgetText(record) {
  const minVal = Number(record.budgetMin ?? 0)
  const maxVal = Number(record.budgetMax ?? 0)
  if (minVal === maxVal) return `${maxVal}`
  return `${minVal} - ${maxVal}`
}

async function loadRegionOptions() {
  try {
    regionOptions.value = await getRegionOptionsApi()
  } catch {
    regionOptions.value = fallbackRegionOptions
  }
}

async function loadList() {
  loading.value = true
  try {
    const res = await listRequirementsApi({ userId: authStore.user?.id })
    list.value = res || []
  } finally {
    loading.value = false
  }
}

function viewMatches(requirementId) {
  router.push(`/student/match/ahp/${requirementId}`)
}

function openEdit(record) {
  Object.assign(editState, {
    id: record.id,
    subjects: [...(record.subjects || [])],
    grade: record.grade,
    schoolPreference: record.schoolPreference || record.school_preference || 'any',
    region: record.region || [record.province, record.city, record.district].filter(Boolean),
    budget: Number(record.budgetMax ?? record.budgetMin ?? 0),
    description: record.description || '',
  })
  editVisible.value = true
}

async function submitEdit() {
  try {
    await editFormRef.value?.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    await updateRequirementApi({
      ...editState,
      budgetMin: Number(editState.budget),
      budgetMax: Number(editState.budget),
    })
    message.success('需求更新成功')
    editVisible.value = false
    await loadList()
  } catch (error) {
    message.error(error?.message || '更新失败')
  } finally {
    saving.value = false
  }
}

async function onDelete(id) {
  try {
    await deleteRequirementApi(id)
    message.success('需求已删除')
    await loadList()
  } catch (error) {
    message.error(error?.message || '删除失败')
  }
}

onMounted(async () => {
  await loadRegionOptions()
  await loadList()
  timerId.value = setInterval(loadList, 10000)
})

onUnmounted(() => {
  if (timerId.value) clearInterval(timerId.value)
})
</script>
