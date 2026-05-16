export const ROLES = {
  STUDENT: 'student',
  TEACHER: 'teacher',
  ADMIN: 'admin',
}

export const ROLE_OPTIONS = [
  { label: '学生', value: ROLES.STUDENT },
  { label: '老师', value: ROLES.TEACHER },
  { label: '管理员', value: ROLES.ADMIN },
]

export const REGISTER_ROLE_OPTIONS = ROLE_OPTIONS.filter((item) => item.value !== ROLES.ADMIN)

export const HOME_ROUTE_BY_ROLE = {
  [ROLES.STUDENT]: '/student/home',
  [ROLES.TEACHER]: '/teacher/home',
  [ROLES.ADMIN]: '/admin/dashboard',
}
