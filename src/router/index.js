import { createRouter, createWebHistory } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { HOME_ROUTE_BY_ROLE, ROLES } from '@/constants/roles'

const roleList = [ROLES.STUDENT, ROLES.TEACHER, ROLES.ADMIN]

const routes = [
  {
    path: '/',
    redirect: '/login',
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/LoginPage.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/RegisterPage.vue'),
    meta: { title: '注册' },
  },
  {
    path: '/student',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true, roles: [ROLES.STUDENT] },
    children: [
      {
        path: 'home',
        name: 'StudentHome',
        component: () => import('@/views/student/StudentHomePage.vue'),
        meta: { title: '学生首页' },
      },
      {
        path: 'requirement/add',
        name: 'StudentRequirementAdd',
        component: () => import('@/views/student/StudentRequirementAddPage.vue'),
        meta: { title: '发布需求' },
      },
      {
        path: 'requirement/list',
        name: 'StudentRequirementList',
        component: () => import('@/views/student/StudentRequirementListPage.vue'),
        meta: { title: '我的需求' },
      },
      {
        path: 'match/ahp/:requirementId',
        name: 'StudentMatchAHP',
        component: () => import('@/views/student/StudentAHPComparePage.vue'),
        meta: { title: 'AHP偏好打分' },
      },
      {
        path: 'match/:requirementId',
        name: 'StudentMatch',
        component: () => import('@/views/student/StudentMatchPage.vue'),
        meta: { title: '匹配结果' },
      },
      {
        path: 'appointment/add/:teacherId',
        name: 'StudentAppointmentAdd',
        component: () => import('@/views/student/StudentAppointmentAddPage.vue'),
        meta: { title: '发起预约' },
      },
      {
        path: 'payment/:appointmentId',
        name: 'StudentPayment',
        component: () => import('@/views/student/StudentPaymentPage.vue'),
        meta: { title: '模拟支付' },
      },
      {
        path: 'schedule',
        name: 'StudentSchedule',
        component: () => import('@/views/shared/SchedulePage.vue'),
        meta: { title: '排课管理', roleView: ROLES.STUDENT },
      },
    ],
  },
  {
    path: '/teacher',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true, roles: [ROLES.TEACHER] },
    children: [
      {
        path: 'home',
        name: 'TeacherHome',
        component: () => import('@/views/teacher/TeacherHomePage.vue'),
        meta: { title: '老师首页' },
      },
      {
        path: 'profile',
        name: 'TeacherProfile',
        component: () => import('@/views/teacher/TeacherProfilePage.vue'),
        meta: { title: '资料认证' },
      },
      {
        path: 'match',
        name: 'TeacherMatch',
        component: () => import('@/views/teacher/TeacherMatchPage.vue'),
        meta: { title: '智能匹配' },
      },
      {
        path: 'appointment/pending',
        name: 'TeacherAppointmentPending',
        component: () => import('@/views/teacher/TeacherAppointmentPendingPage.vue'),
        meta: { title: '预约处理' },
      },
      {
        path: 'schedule',
        name: 'TeacherSchedule',
        component: () => import('@/views/shared/SchedulePage.vue'),
        meta: { title: '排课管理', roleView: ROLES.TEACHER },
      },
      {
        path: 'wallet',
        name: 'TeacherWallet',
        component: () => import('@/views/teacher/TeacherWalletPage.vue'),
        meta: { title: '收入与提现' },
      },
    ],
  },
  {
    path: '/admin',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true, roles: [ROLES.ADMIN] },
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/AdminDashboardPage.vue'),
        meta: { title: '后台首页' },
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/admin/AdminUsersPage.vue'),
        meta: { title: '用户管理' },
      },
      {
        path: 'verification',
        name: 'AdminVerification',
        component: () => import('@/views/admin/AdminVerificationPage.vue'),
        meta: { title: '认证审核' },
      },
      {
        path: 'requirements',
        name: 'AdminRequirements',
        component: () => import('@/views/admin/AdminRequirementsPage.vue'),
        meta: { title: '需求管理' },
      },
      {
        path: 'appointments',
        name: 'AdminAppointments',
        component: () => import('@/views/admin/AdminAppointmentsPage.vue'),
        meta: { title: '预约排课' },
      },
      {
        path: 'reviews',
        name: 'AdminReviews',
        component: () => import('@/views/admin/AdminReviewsPage.vue'),
        meta: { title: '评价反馈' },
      },
      {
        path: 'withdrawals',
        name: 'AdminWithdrawals',
        component: () => import('@/views/admin/AdminWithdrawalsPage.vue'),
        meta: { title: '提现审核' },
      },
      {
        path: 'stats',
        name: 'AdminStats',
        component: () => import('@/views/admin/AdminStatsPage.vue'),
        meta: { title: '数据统计' },
      },
    ],
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true, roles: roleList },
    children: [
      {
        path: 'evaluation/add/:teacherId/:appointmentId',
        name: 'EvaluationAdd',
        component: () => import('@/views/shared/EvaluationAddPage.vue'),
        meta: { title: '发表评价', roles: [ROLES.STUDENT] },
      },
      {
        path: 'feedback/add',
        name: 'FeedbackAdd',
        component: () => import('@/views/shared/FeedbackAddPage.vue'),
        meta: { title: '提交反馈' },
      },
      {
        path: 'feedback/list',
        name: 'FeedbackList',
        component: () => import('@/views/shared/FeedbackListPage.vue'),
        meta: { title: '我的反馈' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  const authRequired = to.matched.some((route) => route.meta.requiresAuth)
  const roleMetaRoutes = to.matched.filter((route) => Array.isArray(route.meta.roles))
  const roleRules = roleMetaRoutes.length > 0 ? roleMetaRoutes[roleMetaRoutes.length - 1].meta.roles : []

  if (to.path === '/login' || to.path === '/register') {
    if (authStore.isAuthenticated) {
      return HOME_ROUTE_BY_ROLE[authStore.role] || '/login'
    }
    return true
  }

  if (authRequired && !authStore.isAuthenticated) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
    }
  }

  if (roleRules.length > 0 && !roleRules.includes(authStore.role)) {
    message.warning('无权限访问该页面')
    return HOME_ROUTE_BY_ROLE[authStore.role] || '/login'
  }

  return true
})

router.afterEach((to) => {
  document.title = `${to.meta?.title || '家教系统'} - 家教智能匹配与预约系统`
})

export default router
