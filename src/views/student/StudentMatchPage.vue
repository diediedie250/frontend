<template>
  <div class="page-card match-page">
    <div class="match-header">
      <div>
        <h2 class="page-title">智能匹配结果（Top 5）</h2>
        <p>需求 ID：{{ requirementId }}</p>
      </div>
      <a-space>
        <a-button @click="goReScore">重新打分</a-button>
        <a-button @click="loadMatches" :loading="loading">重新计算</a-button>
      </a-space>
    </div>

    <a-card class="weight-card" v-if="ahp">
      <template #title>AHP 权重与一致性检验</template>
      <a-space wrap>
        <a-tag color="blue">价格匹配度：{{ formatWeight(ahp.weights?.price_match) }}</a-tag>
        <a-tag color="blue">院校层次：{{ formatWeight(ahp.weights?.college_level) }}</a-tag>
        <a-tag color="blue">家教经验：{{ formatWeight(ahp.weights?.experience) }}</a-tag>
        <a-tag color="blue">时间匹配度：{{ formatWeight(ahp.weights?.time_match) }}</a-tag>
        <a-tag color="blue">服务评分：{{ formatWeight(ahp.weights?.service_rating) }}</a-tag>
        <a-tag :color="ahp.passed ? 'success' : 'error'">CR={{ Number(ahp.CR || 0).toFixed(4) }}</a-tag>
      </a-space>
    </a-card>

    <a-empty v-if="!loading && list.length === 0" description="暂无可用匹配老师" />

    <a-row v-else :gutter="[16, 16]">
      <a-col :xs="24" :md="12" :lg="8" v-for="item in list" :key="item.tutorId">
        <a-card hoverable class="match-card">
          <template #title>
            <div class="card-title">
              <span class="title-left">
                <SafeAvatar :src="item.avatarUrl" :name="item.tutorName" />
                <span>{{ item.tutorName }}</span>
              </span>
              <a-tag color="green">Top {{ item.rank }}</a-tag>
            </div>
          </template>

          <p>综合得分：{{ Number(item.ahpScore || 0).toFixed(2) }}</p>
          <p>TOPSIS 分：{{ Number(item.topsisScore || 0).toFixed(4) }}</p>
          <p>地区：{{ item.regionText || '-' }}</p>
          <p>院校层次：{{ normalizeCollegeLevel(item.collegeLevel || item.college_level) }}</p>
          <p>评分：{{ Number(item.avgScore || 0).toFixed(1) }}（{{ item.evaluationCount || 0 }}条）</p>
          <p>擅长科目：{{ (item.subjects || []).join(' / ') || '-' }}</p>
          <p>收费标准：{{ item.fee }} 元/小时</p>
          <p>教学经验：{{ item.experience }} 年</p>

          <a-space>
            <a-button size="small" @click="openDetail(item)">查看详情</a-button>
            <a-button size="small" type="primary" ghost @click="toAppointment(item.tutorId)">预约</a-button>
            <a-button size="small" :type="isFavorite(item.tutorId) ? 'primary' : 'default'" @click="toggleFavorite(item.tutorId)">
              {{ isFavorite(item.tutorId) ? '已收藏' : '收藏' }}
            </a-button>
          </a-space>
        </a-card>
      </a-col>
    </a-row>

    <a-drawer v-model:open="detailOpen" title="老师详情" width="440">
      <template v-if="currentDetail">
        <p>姓名：{{ currentDetail.tutorName }}</p>
        <p>地区：{{ currentDetail.regionText || '-' }}</p>
        <p>擅长：{{ (currentDetail.subjects || []).join(' / ') }}</p>
        <p>综合得分：{{ Number(currentDetail.ahpScore || 0).toFixed(2) }}</p>
        <p>TOPSIS：{{ Number(currentDetail.topsisScore || 0).toFixed(4) }}</p>
        <p>收费：{{ currentDetail.fee }} 元/小时</p>
        <p>经验：{{ currentDetail.experience }} 年</p>
        <p>简介：{{ currentDetail.intro || '暂无' }}</p>

        <a-divider />

        <p>评价概览：平均 {{ evaluationSummary.avg }} 分，共 {{ evaluationSummary.count }} 条</p>
        <a-list size="small" :loading="evaluationLoading" :data-source="evaluations.slice(0, 5)">
          <template #renderItem="{ item }">
            <a-list-item>
              <div>{{ item.score }}分 · {{ (item.tags || []).join('、') || '无标签' }}</div>
              <div class="eval-comment">{{ item.comment }}</div>
            </a-list-item>
          </template>
        </a-list>
      </template>
    </a-drawer>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import SafeAvatar from '@/components/SafeAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { getFavoriteTutorIds, getStudentMatchListApi, toggleFavoriteTutorApi } from '@/api/modules/match'
import { listTeacherEvaluationsApi } from '@/api/modules/evaluation'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const list = ref([])
const ahp = ref(null)
const favoriteIds = ref([])
const detailOpen = ref(false)
const currentDetail = ref(null)
const evaluations = ref([])
const evaluationLoading = ref(false)

const requirementId = route.params.requirementId

const evaluationSummary = computed(() => {
  if (!evaluations.value.length) return { avg: 0, count: 0 }
  const total = evaluations.value.reduce((sum, item) => sum + Number(item.score || 0), 0)
  return { avg: (total / evaluations.value.length).toFixed(1), count: evaluations.value.length }
})

function loadStoredComparisons() {
  const raw = sessionStorage.getItem(`ahp_${requirementId}`)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length !== 10) return null
    return parsed.map((item) => Number(item))
  } catch {
    return null
  }
}

function normalizeCollegeLevel(value) {
  if (value === '985_211') return '985/211'
  if (value === 'shuangfei') return '双非'
  return '未填写'
}

function formatWeight(value) {
  return Number(value || 0).toFixed(4)
}

function isFavorite(tutorId) {
  return favoriteIds.value.includes(tutorId)
}

async function loadMatches() {
  const sliderValues = loadStoredComparisons()
  if (!sliderValues) {
    message.warning('请先完成 AHP 打分')
    router.replace(`/student/match/ahp/${requirementId}`)
    return
  }

  loading.value = true
  try {
    const res = await getStudentMatchListApi(requirementId, { ahpComparisons: sliderValues })
    const payload = Array.isArray(res) ? { top5: res, ahp: null } : res
    list.value = payload.top5 || []
    ahp.value = payload.ahp || null
    favoriteIds.value = getFavoriteTutorIds(authStore.user?.id)
    sessionStorage.setItem(`match_${requirementId}`, JSON.stringify(payload))
  } finally {
    loading.value = false
  }
}

async function openDetail(item) {
  currentDetail.value = item
  detailOpen.value = true
  evaluationLoading.value = true
  try {
    evaluations.value = await listTeacherEvaluationsApi(item.tutorId)
  } finally {
    evaluationLoading.value = false
  }
}

function toAppointment(teacherId) {
  router.push({ path: `/student/appointment/add/${teacherId}`, query: { requirementId } })
}

function goReScore() {
  router.push(`/student/match/ahp/${requirementId}`)
}

async function toggleFavorite(tutorId) {
  try {
    const res = await toggleFavoriteTutorApi({ userId: authStore.user?.id, tutorId })
    favoriteIds.value = getFavoriteTutorIds(authStore.user?.id)
    message.success(res?.favorited ? '收藏成功' : '已取消收藏')
  } catch (error) {
    message.error(error?.message || '操作失败')
  }
}

onMounted(() => {
  const cached = sessionStorage.getItem(`match_${requirementId}`)
  if (cached) {
    try {
      const payload = JSON.parse(cached)
      list.value = payload?.top5 || []
      ahp.value = payload?.ahp || null
    } catch {
      // ignore cache parse error
    }
  }
  loadMatches()
})
</script>

<style scoped>
.match-page {
  animation: fade-up 360ms ease;
}

.match-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.match-header p {
  margin: 0;
  color: #5e738c;
}

.weight-card {
  margin-bottom: 14px;
}

.match-card p {
  margin: 0 0 8px;
  color: #4f667f;
}

.card-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.title-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.eval-comment {
  color: #5f738a;
}

@media (max-width: 860px) {
  .match-header {
    flex-direction: column;
  }
}
</style>
