<template>
  <div class="teacher-home fade-stagger">
    <section class="hero-panel">
      <p class="hero-kicker">Teacher Workspace</p>
      <h2>高效接单，稳步提升教学收入</h2>
      <p>完善资料认证后可获得更高曝光，平台按学科与地域推荐学生需求，支持预约管理、排课追踪和自动结算。</p>
    </section>

    <section class="page-card">
      <div class="section-head">
        <h3>老师工作台</h3>
        <p>你可以从以下入口快速完成日常操作</p>
      </div>

      <a-row :gutter="[16, 16]">
        <a-col :xs="24" :md="12" v-for="item in cards" :key="item.path">
          <a-card hoverable class="feature-card" @click="go(item.path)">
            <div class="feature-head">
              <component :is="item.icon" />
              <h4>{{ item.title }}</h4>
            </div>
            <p class="feature-main">{{ item.value }}</p>
            <p class="feature-desc">{{ item.desc }}</p>
          </a-card>
        </a-col>
      </a-row>
    </section>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { AuditOutlined, CalendarOutlined, TeamOutlined, WalletOutlined } from '@ant-design/icons-vue'

const router = useRouter()

const cards = [
  {
    title: '资料认证',
    value: '完善教师认证信息',
    desc: '上传头像、学生证并提交审核，提高学生信任度。',
    path: '/teacher/profile',
    icon: AuditOutlined,
  },
  {
    title: '需求匹配',
    value: '查看推荐学生需求',
    desc: '按匹配度排序展示可接单需求，支持一键接单与拒绝。',
    path: '/teacher/match',
    icon: TeamOutlined,
  },
  {
    title: '预约处理',
    value: '处理待确认预约',
    desc: '对学生预约进行同意或拒绝，减少沟通等待成本。',
    path: '/teacher/appointment/pending',
    icon: CalendarOutlined,
  },
  {
    title: '收入提现',
    value: '查看账单与申请提现',
    desc: '授课完成自动结算，实时查看余额与提现审核状态。',
    path: '/teacher/wallet',
    icon: WalletOutlined,
  },
]

function go(path) {
  router.push(path)
}
</script>

<style scoped>
.teacher-home {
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

.feature-card {
  height: 100%;
}

.feature-head {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #10528f;
}

.feature-head h4 {
  margin: 0;
  font-size: 18px;
}

.feature-main {
  margin: 10px 0 6px;
  color: #143d70;
  font-size: 16px;
  font-weight: 600;
}

.feature-desc {
  margin: 0;
  color: #5b728b;
  line-height: 1.7;
}
</style>
