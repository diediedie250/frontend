export const subjectOptions = [
  '语文',
  '数学',
  '英语',
  '物理',
  '化学',
  '生物',
  '历史',
  '地理',
  '政治',
  'Python编程',
].map((item) => ({ label: item, value: item }))

export const gradeOptions = [
  '小学',
  '初一',
  '初二',
  '初三',
  '高一',
  '高二',
  '高三',
  '大学',
].map((item) => ({ label: item, value: item }))

export const learningStageOptions = [
  { label: '小学', value: 'primary' },
  { label: '初中', value: 'middle' },
  { label: '高中', value: 'high' },
]

export const schoolPreferenceOptions = [
  { label: '不限', value: 'any' },
  { label: '985/211 优先', value: '985_211' },
  { label: '双非优先', value: 'shuangfei' },
]

export const teachingLevelOptions = [
  { label: '小学', value: 'primary' },
  { label: '初中', value: 'middle' },
  { label: '高中', value: 'high' },
]

export const collegeLevelOptions = [
  { label: '985/211', value: '985_211' },
  { label: '双非', value: 'shuangfei' },
]

export const feedbackTypeOptions = [
  { label: '功能异常', value: '功能异常' },
  { label: '投诉', value: '投诉' },
  { label: '建议', value: '建议' },
]

export const evaluationTagOptions = [
  '教学耐心',
  '讲解清晰',
  '备课认真',
  '沟通顺畅',
  '提分明显',
].map((item) => ({ label: item, value: item }))
