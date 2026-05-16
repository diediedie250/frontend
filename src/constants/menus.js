import { ROLES } from '@/constants/roles'

export const menuMap = {
  [ROLES.STUDENT]: [
    { key: '/student/home', label: '学生首页' },
    { key: '/student/requirement/add', label: '发布需求' },
    { key: '/student/requirement/list', label: '我的需求' },
    { key: '/student/schedule', label: '排课管理' },
    { key: '/feedback/add', label: '提交反馈' },
    { key: '/feedback/list', label: '我的反馈' },
  ],
  [ROLES.TEACHER]: [
    { key: '/teacher/home', label: '老师首页' },
    { key: '/teacher/profile', label: '资料认证' },
    { key: '/teacher/match', label: '智能匹配' },
    { key: '/teacher/appointment/pending', label: '预约处理' },
    { key: '/teacher/schedule', label: '排课管理' },
    { key: '/teacher/wallet', label: '收入提现' },
    { key: '/feedback/add', label: '提交反馈' },
    { key: '/feedback/list', label: '我的反馈' },
  ],
  [ROLES.ADMIN]: [
    { key: '/admin/dashboard', label: '后台首页' },
    { key: '/admin/users', label: '用户管理' },
    { key: '/admin/verification', label: '认证审核' },
    { key: '/admin/requirements', label: '需求管理' },
    { key: '/admin/appointments', label: '预约排课' },
    { key: '/admin/reviews', label: '评价反馈' },
    { key: '/admin/withdrawals', label: '提现审核' },
    { key: '/admin/stats', label: '数据统计' },
  ],
}
