<template>
  <div class="admin-dashboard fade-stagger">
    <section class="hero-panel">
      <p class="hero-kicker">Admin Console</p>
      <h2>平台运营总览</h2>
      <p>聚合用户、认证、预约、评价与提现数据，帮助管理员快速识别异常并推动系统稳定运行。</p>
    </section>

    <section class="page-card">
      <div class="section-head">
        <h3>核心指标</h3>
        <p>以下指标实时反映平台关键业务状态</p>
      </div>

      <a-row :gutter="[16, 16]">
        <a-col :xs="24" :sm="12" :xl="8" v-for="item in statCards" :key="item.key">
          <a-card class="metric-card">
            <div class="metric-head">
              <component :is="item.icon" />
              <span>{{ item.title }}</span>
            </div>
            <strong class="metric-value">{{ stats[item.key] }}</strong>
            <p class="metric-desc">{{ item.desc }}</p>
          </a-card>
        </a-col>
      </a-row>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive } from 'vue'
import {
  CheckCircleOutlined,
  CommentOutlined,
  DollarOutlined,
  TeamOutlined,
  CalendarOutlined,
} from '@ant-design/icons-vue'
import { getAdminStatsApi } from '@/api/modules/admin'

const stats = reactive({
  totalUsers: 0,
  certifiedTeachers: 0,
  completedAppointments: 0,
  totalEvaluations: 0,
  pendingWithdrawals: 0,
})

const statCards = computed(() => [
  {
    key: 'totalUsers',
    title: '注册用户数',
    desc: '包含学生、老师和管理员账号',
    icon: TeamOutlined,
  },
  {
    key: 'certifiedTeachers',
    title: '认证老师数',
    desc: '已通过资质审核的老师总量',
    icon: CheckCircleOutlined,
  },
  {
    key: 'completedAppointments',
    title: '预约完成数',
    desc: '已授课并完成状态流转的预约',
    icon: CalendarOutlined,
  },
  {
    key: 'totalEvaluations',
    title: '评价总数',
    desc: '学生提交的授课评价条目总计',
    icon: CommentOutlined,
  },
  {
    key: 'pendingWithdrawals',
    title: '待审提现数',
    desc: '等待管理员审核的提现请求',
    icon: DollarOutlined,
  },
])

async function loadStats() {
  const res = await getAdminStatsApi()
  Object.assign(stats, res || {})
}

onMounted(loadStats)
</script>

<style scoped>
.admin-dashboard {
  display: grid;
  gap: 16px;
}

.hero-panel {
  border-radius: 18px;
  border: 1px solid rgba(31, 111, 235, 0.17);
  background:
    linear-gradient(150deg, rgba(255, 255, 255, 0.9), rgba(236, 249, 255, 0.88)),
    radial-gradient(circle at 90% 15%, rgba(20, 184, 166, 0.16), transparent 30%);
  box-shadow: 0 12px 30px rgba(16, 24, 40, 0.1);
  padding: 22px;
}

.hero-kicker {
  margin: 0;
  color: #2d74b3;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.hero-panel h2 {
  margin: 8px 0 10px;
  color: #123f78;
  font-size: 30px;
}

.hero-panel p {
  margin: 0;
  color: #4c637b;
  line-height: 1.8;
}

.section-head {
  margin-bottom: 12px;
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

.metric-card {
  height: 100%;
}

.metric-head {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #2163a1;
  font-weight: 600;
}

.metric-value {
  display: block;
  margin: 12px 0 6px;
  color: #153f72;
  font-size: 30px;
  line-height: 1.1;
}

.metric-desc {
  margin: 0;
  color: #5b728b;
  line-height: 1.6;
}
</style>
