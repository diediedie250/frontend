<template>
  <a-layout class="layout-shell">
    <a-layout-sider
      v-model:collapsed="collapsed"
      theme="light"
      :width="248"
      :collapsed-width="80"
      breakpoint="lg"
      class="layout-sider"
      @breakpoint="handleBreakpoint"
    >
      <div class="brand-block" @click="goHome">
        <div class="brand-mark">知</div>
        <div v-if="!collapsed" class="brand-copy">
          <strong>知行家教</strong>
          <span>智能匹配与预约系统</span>
        </div>
      </div>

      <a-menu mode="inline" :selected-keys="[activeMenuKey]" :items="menuItems" @click="onMenuClick" />
    </a-layout-sider>

    <a-layout>
      <a-layout-header class="layout-header">
        <div class="header-left">
          <a-button type="text" class="collapse-btn" @click="collapsed = !collapsed">
            <menu-unfold-outlined v-if="collapsed" />
            <menu-fold-outlined v-else />
          </a-button>

          <div class="header-title-group">
            <div class="header-title">{{ currentTitle }}</div>
            <div class="header-subtitle">{{ headerSubtitle }}</div>
          </div>
        </div>

        <div class="header-right">
          <a-tag class="role-pill">{{ roleLabel }}</a-tag>
          <div class="user-chip">
            <user-outlined />
            <span>{{ authStore.user?.nickname || authStore.user?.account || '访客' }}</span>
          </div>
          <a-button type="link" class="logout-btn" @click="handleLogout">退出登录</a-button>
        </div>
      </a-layout-header>

      <a-layout-content class="layout-content">
        <router-view />
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup>
import { computed, h, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  AuditOutlined,
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  FileSearchOutlined,
  HomeOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MessageOutlined,
  ProfileOutlined,
  ScheduleOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { menuMap } from '@/constants/menus'
import { HOME_ROUTE_BY_ROLE, ROLES } from '@/constants/roles'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const collapsed = ref(false)

function menuIconByKey(key) {
  if (key.endsWith('/home') || key.endsWith('/dashboard')) return HomeOutlined
  if (key.includes('/requirement')) return BookOutlined
  if (key.includes('/profile')) return AuditOutlined
  if (key.includes('/match')) return TeamOutlined
  if (key.includes('/appointment')) return CalendarOutlined
  if (key.includes('/schedule')) return ScheduleOutlined
  if (key.includes('/feedback')) return MessageOutlined
  if (key.includes('/wallet') || key.includes('/withdraw')) return WalletOutlined
  if (key.includes('/users')) return ProfileOutlined
  if (key.includes('/verification')) return CheckCircleOutlined
  if (key.includes('/reviews')) return FileSearchOutlined
  if (key.includes('/stats')) return BarChartOutlined
  return HomeOutlined
}

const menuItems = computed(() =>
  (menuMap[authStore.role] || []).map((item) => ({
    key: item.key,
    label: item.label,
    icon: h(menuIconByKey(item.key)),
  })),
)

const activeMenuKey = computed(() => {
  const matched = (menuMap[authStore.role] || []).find((item) => route.path.startsWith(item.key))
  return matched?.key || route.path
})

const currentTitle = computed(() => {
  const matched = (menuMap[authStore.role] || []).find((item) => route.path.startsWith(item.key))
  return matched?.label || route.meta?.title || '家教智能匹配与预约系统'
})

const headerSubtitle = computed(() => {
  if (authStore.role === ROLES.STUDENT) return '按学科与地区快速找到合适老师'
  if (authStore.role === ROLES.TEACHER) return '高效管理认证、预约、排课与收入'
  if (authStore.role === ROLES.ADMIN) return '统一审核平台数据与关键流程'
  return '教育服务平台'
})

const roleLabel = computed(() => {
  if (authStore.role === ROLES.STUDENT) return '学生端'
  if (authStore.role === ROLES.TEACHER) return '老师端'
  if (authStore.role === ROLES.ADMIN) return '管理端'
  return '未登录'
})

function onMenuClick({ key }) {
  if (key !== route.path) {
    router.push(key)
  }
}

function goHome() {
  const path = HOME_ROUTE_BY_ROLE[authStore.role]
  if (path) router.push(path)
}

function handleBreakpoint(broken) {
  collapsed.value = broken
}

async function handleLogout() {
  await authStore.logout()
  message.success('已退出登录')
  router.push('/login')
}

if (route.path === '/' && authStore.role) {
  router.replace(HOME_ROUTE_BY_ROLE[authStore.role] || '/login')
}
</script>

<style scoped>
.layout-shell {
  min-height: 100vh;
}

.layout-sider {
  border-right: 1px solid rgba(31, 111, 235, 0.12);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(243, 249, 255, 0.96) 100%) !important;
}

.brand-block {
  height: 70px;
  margin: 10px 10px 12px;
  border-radius: 14px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  background: linear-gradient(135deg, #1f6feb 0%, #0ea5e9 70%, #22c55e 100%);
  color: #fff;
  box-shadow: 0 10px 24px rgba(31, 111, 235, 0.26);
}

.brand-mark {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 18px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.18);
}

.brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-copy strong {
  font-size: 15px;
  line-height: 1.2;
}

.brand-copy span {
  opacity: 0.9;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.layout-header {
  height: 72px;
  padding: 0 18px 0 14px;
  background: rgba(255, 255, 255, 0.88);
  border-bottom: 1px solid rgba(31, 111, 235, 0.12);
  display: flex;
  align-items: center;
  justify-content: space-between;
  backdrop-filter: blur(8px);
}

.header-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.collapse-btn {
  width: 38px;
  height: 38px;
  border-radius: 10px;
}

.header-title-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
  justify-content: center;
}

.header-title {
  color: #113b73;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.35;
  padding-top: 2px;
}

.header-subtitle {
  color: #5f7190;
  font-size: 12px;
  line-height: 1.35;
}

.header-right {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.role-pill {
  border-radius: 999px;
  padding-inline: 10px;
  color: #0a4f8c;
  background: rgba(186, 230, 253, 0.45);
  border: 1px solid rgba(14, 116, 218, 0.24);
}

.user-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 10px;
  background: rgba(231, 243, 255, 0.88);
  color: #28537e;
  max-width: 260px;
}

.user-chip span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.logout-btn {
  color: #c62828;
}

.layout-content {
  margin: 16px;
}

:deep(.ant-menu) {
  background: transparent;
  border-right: none !important;
  padding-inline: 6px;
}

:deep(.ant-menu-item) {
  border-radius: 10px;
  margin-inline: 0;
  margin-block: 4px;
  height: 42px;
  line-height: 1.4;
  display: flex;
  align-items: center;
}

:deep(.ant-menu-title-content) {
  position: relative;
  top: 1px;
  line-height: 1.4;
}

:deep(.ant-menu-item-selected) {
  background: linear-gradient(90deg, rgba(31, 111, 235, 0.14), rgba(16, 185, 129, 0.12)) !important;
  color: #0f4ca6 !important;
  font-weight: 600;
}

@media (max-width: 960px) {
  .layout-content {
    margin: 10px;
  }

  .header-subtitle,
  .user-chip {
    display: none;
  }
}
</style>
