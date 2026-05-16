<template>
  <div class="student-home fade-stagger">
    <section class="hero-banner">
      <div class="hero-main">
        <p class="hero-kicker">Student Workspace</p>
        <h2>选老师，更快也更准</h2>
        <p>
          按学科与地区筛选老师，系统按匹配度排序推荐，支持直接预约与支付，授课进度和评价记录全流程可追踪。
        </p>
        <div class="hero-actions">
          <a-button type="primary" size="large" @click="go('/student/requirement/add')">发布新需求</a-button>
          <a-button size="large" @click="go('/student/requirement/list')">查看我的需求</a-button>
          <a-button size="large" @click="go('/student/schedule')">进入排课管理</a-button>
        </div>
      </div>

      <div class="hero-metrics">
        <div class="metric-card">
          <span>候选老师</span>
          <strong>{{ RECOMMEND_POOL_ENABLED ? teacherCards.length : '已关闭' }}</strong>
          <small>{{ RECOMMEND_POOL_ENABLED ? '根据当前筛选实时更新' : '推荐池维护中，暂不开放' }}</small>
        </div>
        <div class="metric-card">
          <span>当前筛选</span>
          <strong>{{ filters.subject || '全部学科' }}</strong>
          <small>{{ filters.region?.length ? filters.region.join(' / ') : '全国范围' }}</small>
        </div>
      </div>
    </section>

    <section class="page-card">
      <div class="section-head">
        <h3>老师推荐池</h3>
        <p>可按学科与地区精准筛选</p>
      </div>

      <template v-if="RECOMMEND_POOL_ENABLED">
        <div class="toolbar filter-toolbar">
          <a-select
            v-model:value="filters.subject"
            allow-clear
            :options="subjectOptions"
            placeholder="按科目筛选"
            style="width: 180px"
          />
          <a-cascader
            v-model:value="filters.region"
            :options="regionOptions"
            allow-clear
            placeholder="按省市区筛选"
            style="width: 320px"
          />
          <a-button type="primary" @click="loadTeachers" :loading="loading">应用筛选</a-button>
          <a-button @click="resetFilter">重置</a-button>
        </div>

        <a-skeleton v-if="loading" active :paragraph="{ rows: 6 }" />

        <a-empty v-else-if="teacherCards.length === 0" description="暂无匹配老师" />

        <a-row v-else :gutter="[16, 16]" class="teacher-grid">
          <a-col :xs="24" :md="12" :xl="8" v-for="item in pagedTeacherCards" :key="item.teacherId">
            <a-card hoverable class="teacher-card">
              <div class="teacher-head">
                <div class="teacher-id">
                  <SafeAvatar :src="item.avatarUrl" :name="item.name" :size="46" />
                  <div>
                    <h4>{{ item.name }}</h4>
                    <p>{{ item.regionText || '地区待完善' }}</p>
                  </div>
                </div>
                <div class="price-pill">¥{{ item.fee }}/小时</div>
              </div>

              <div class="teacher-meta">
                <span class="meta-key">擅长科目</span>
                <span class="meta-value">{{ (item.subjects || []).join(' / ') || '暂无' }}</span>
              </div>

              <div class="teacher-meta">
                <span class="meta-key">综合评分</span>
                <span class="meta-value">
                  {{ Number(item.avgScore || 0).toFixed(1) }} 分（{{ item.evaluationCount || 0 }}条）
                </span>
              </div>

              <p class="teacher-intro">{{ item.intro || '该老师暂未填写简介。' }}</p>

              <div class="review-title">近期评价</div>
              <a-list size="small" :data-source="(item.highlights || []).slice(0, 2)" class="review-list">
                <template #renderItem="{ item: row }">
                  <a-list-item>
                    <span class="review-score">{{ row.score }}分</span>
                    <span class="review-comment">{{ row.comment }}</span>
                  </a-list-item>
                </template>
              </a-list>

              <a-button type="primary" block @click="toAppointment(item.teacherId)">立即预约</a-button>
            </a-card>
          </a-col>
        </a-row>

        <div v-if="teacherCards.length > pageSize" class="pager-wrap">
          <a-pagination
            v-model:current="currentPage"
            :total="teacherCards.length"
            :page-size="pageSize"
            :show-size-changer="false"
          />
        </div>
      </template>
      <div v-else class="pool-closed-wrap">
        <a-alert
          type="warning"
          show-icon
          message="老师推荐池已临时关闭"
          description="当前仅关闭推荐池展示，学生仍可正常发布需求、查看匹配结果并发起预约。"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import SafeAvatar from '@/components/SafeAvatar.vue'
import { subjectOptions } from '@/constants/options'
import { fallbackRegionOptions } from '@/constants/regions'
import { getRegionOptionsApi } from '@/api/modules/meta'
import { listStudentTeacherCardsApi } from '@/api/modules/teacher'

const RECOMMEND_POOL_ENABLED = false

const router = useRouter()
const loading = ref(false)
const teacherCards = ref([])
const currentPage = ref(1)
const pageSize = 10
const regionOptions = ref(fallbackRegionOptions)
const filters = reactive({
  subject: undefined,
  region: [],
})

const pagedTeacherCards = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return teacherCards.value.slice(start, start + pageSize)
})

function go(path) {
  router.push(path)
}

function toAppointment(teacherId) {
  router.push(`/student/appointment/add/${teacherId}`)
}

async function loadTeachers() {
  if (!RECOMMEND_POOL_ENABLED) {
    teacherCards.value = []
    return
  }
  loading.value = true
  try {
    const [province, city, district] = filters.region
    teacherCards.value = await listStudentTeacherCardsApi({
      subject: filters.subject,
      province,
      city,
      district,
    })
    currentPage.value = 1
  } catch (error) {
    message.error(error?.message || '加载老师列表失败')
  } finally {
    loading.value = false
  }
}

function resetFilter() {
  filters.subject = undefined
  filters.region = []
  if (!RECOMMEND_POOL_ENABLED) return
  loadTeachers()
}

onMounted(async () => {
  try {
    regionOptions.value = await getRegionOptionsApi()
  } catch {
    regionOptions.value = fallbackRegionOptions
  }
  if (RECOMMEND_POOL_ENABLED) {
    await loadTeachers()
  }
})
</script>

<style scoped>
.student-home {
  display: grid;
  gap: 16px;
}

.hero-banner {
  padding: 22px;
  border-radius: 18px;
  border: 1px solid rgba(31, 111, 235, 0.18);
  background:
    linear-gradient(140deg, rgba(255, 255, 255, 0.95), rgba(243, 250, 255, 0.88)),
    radial-gradient(circle at 80% 10%, rgba(20, 184, 166, 0.16), transparent 28%);
  box-shadow: 0 12px 30px rgba(16, 24, 40, 0.1);
  display: grid;
  grid-template-columns: 1.3fr 0.9fr;
  gap: 18px;
}

.hero-kicker {
  margin: 0;
  color: #3572ad;
  letter-spacing: 0.5px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.hero-main h2 {
  margin: 8px 0 10px;
  color: #123f78;
  font-size: 30px;
  line-height: 1.25;
}

.hero-main p {
  margin: 0;
  color: #496078;
  line-height: 1.8;
}

.hero-actions {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hero-metrics {
  display: grid;
  gap: 12px;
}

.metric-card {
  border-radius: 14px;
  border: 1px solid rgba(31, 111, 235, 0.13);
  background: rgba(255, 255, 255, 0.82);
  padding: 14px;
  display: grid;
  gap: 4px;
}

.metric-card span {
  color: #55708d;
  font-size: 13px;
}

.metric-card strong {
  color: #13467f;
  font-size: 26px;
  line-height: 1.1;
}

.metric-card small {
  color: #71859c;
}

.section-head {
  margin-bottom: 10px;
}

.section-head h3 {
  margin: 0;
  color: #123f78;
  font-size: 22px;
}

.section-head p {
  margin: 6px 0 0;
  color: #60758f;
}

.filter-toolbar {
  margin-bottom: 18px;
}

.teacher-grid {
  margin-top: 2px;
}

.teacher-card {
  height: 100%;
}

.teacher-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.teacher-id {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.teacher-id h4 {
  margin: 0;
  font-size: 18px;
  color: #173f6f;
}

.teacher-id p {
  margin: 2px 0 0;
  color: #67809b;
  font-size: 13px;
}

.price-pill {
  white-space: nowrap;
  color: #0f4f87;
  font-weight: 700;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(219, 239, 255, 0.85);
}

.teacher-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 8px;
}

.meta-key {
  color: #68819b;
  flex: 0 0 auto;
}

.meta-value {
  color: #203f60;
  text-align: right;
}

.teacher-intro {
  margin: 10px 0;
  color: #506881;
  line-height: 1.6;
  min-height: 45px;
}

.review-title {
  color: #5e7591;
  font-weight: 600;
  margin-bottom: 4px;
}

.review-list {
  margin-bottom: 10px;
}

.review-score {
  color: #0f5f95;
  margin-right: 8px;
  white-space: nowrap;
}

.review-comment {
  color: #5f738a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pager-wrap {
  margin-top: 18px;
  display: flex;
  justify-content: center;
}

.pool-closed-wrap {
  margin-top: 12px;
}

@media (max-width: 980px) {
  .hero-banner {
    grid-template-columns: 1fr;
  }

  .hero-main h2 {
    font-size: 26px;
  }
}
</style>
