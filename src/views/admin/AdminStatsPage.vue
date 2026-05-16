<template>
  <div class="page-card">
    <h2 class="page-title">数据统计</h2>
    <div class="toolbar">
      <a-button @click="loadStats" :loading="loading">刷新统计</a-button>
    </div>

    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :md="12" :lg="6" v-for="item in metricCards" :key="item.key">
        <a-card>
          <a-statistic :title="item.title" :value="item.value" />
        </a-card>
      </a-col>
    </a-row>

    <a-card class="chart-card" title="关键指标占比（示意）">
      <div v-for="item in metricBars" :key="item.key" class="bar-row">
        <span class="bar-label">{{ item.label }}</span>
        <a-progress :percent="item.percent" :stroke-color="item.color" />
      </div>
    </a-card>

    <a-row class="region-row" :gutter="[16, 16]">
      <a-col :xs="24" :lg="12">
        <a-card title="需求城市分布 TOP 10">
          <a-empty v-if="!requirementCityStats.length" description="暂无地区需求数据" />
          <div v-else>
            <div v-for="item in requirementCityStats" :key="`req-${item.city}`" class="bar-row">
              <span class="bar-label">{{ item.city }}</span>
              <a-progress
                :percent="toPercent(item.count, requirementMax)"
                :format="() => `${item.count}`"
                :stroke-color="'#1677ff'"
              />
            </div>
          </div>
        </a-card>
      </a-col>
      <a-col :xs="24" :lg="12">
        <a-card title="老师城市分布 TOP 10">
          <a-empty v-if="!teacherCityStats.length" description="暂无地区老师数据" />
          <div v-else>
            <div v-for="item in teacherCityStats" :key="`teacher-${item.city}`" class="bar-row">
              <span class="bar-label">{{ item.city }}</span>
              <a-progress
                :percent="toPercent(item.count, teacherMax)"
                :format="() => `${item.count}`"
                :stroke-color="'#52c41a'"
              />
            </div>
          </div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { getAdminRegionStatsApi, getAdminStatsApi } from '@/api/modules/admin'

const loading = ref(false)
const stats = reactive({
  totalUsers: 0,
  certifiedTeachers: 0,
  completedAppointments: 0,
  totalEvaluations: 0,
  pendingWithdrawals: 0,
})
const regionStats = reactive({
  requirementCityStats: [],
  teacherCityStats: [],
})

const metricCards = computed(() => [
  { key: 'u', title: '注册用户数', value: stats.totalUsers },
  { key: 't', title: '认证老师数', value: stats.certifiedTeachers },
  { key: 'a', title: '预约完成数', value: stats.completedAppointments },
  { key: 'e', title: '评价总数', value: stats.totalEvaluations },
  { key: 'w', title: '待审提现数', value: stats.pendingWithdrawals },
])

const metricBars = computed(() => {
  const base = Math.max(stats.totalUsers, 1)
  return [
    {
      key: 'teacher',
      label: '认证老师占比',
      percent: Math.round((stats.certifiedTeachers / base) * 100),
      color: '#52c41a',
    },
    {
      key: 'appointment',
      label: '预约完成占比',
      percent: Math.min(100, Math.round((stats.completedAppointments / base) * 100)),
      color: '#1677ff',
    },
    {
      key: 'evaluation',
      label: '评价活跃占比',
      percent: Math.min(100, Math.round((stats.totalEvaluations / base) * 100)),
      color: '#fa8c16',
    },
  ]
})

const requirementCityStats = computed(() => regionStats.requirementCityStats.slice(0, 10))
const teacherCityStats = computed(() => regionStats.teacherCityStats.slice(0, 10))
const requirementMax = computed(() => Math.max(...requirementCityStats.value.map((item) => item.count), 1))
const teacherMax = computed(() => Math.max(...teacherCityStats.value.map((item) => item.count), 1))

function toPercent(value, maxValue) {
  if (!maxValue) return 0
  return Math.min(100, Math.round((Number(value || 0) / Number(maxValue)) * 100))
}

async function loadStats() {
  loading.value = true
  try {
    const [coreStats, regionalStats] = await Promise.all([getAdminStatsApi(), getAdminRegionStatsApi()])
    Object.assign(stats, coreStats || {})
    Object.assign(regionStats, {
      requirementCityStats: regionalStats?.requirementCityStats || [],
      teacherCityStats: regionalStats?.teacherCityStats || [],
    })
  } finally {
    loading.value = false
  }
}

onMounted(loadStats)
</script>

<style scoped>
.chart-card {
  margin-top: 16px;
}

.bar-row {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}

.bar-label {
  color: #595959;
}

.region-row {
  margin-top: 16px;
}
</style>
