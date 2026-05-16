<template>
  <div class="page-card ahp-page">
    <div class="ahp-header">
      <div>
        <h2 class="page-title">AHP 偏好打分</h2>
        <p>需求 ID：{{ requirementId }}。请完成 10 组两两比较，再进行智能匹配。</p>
      </div>
      <a-tag color="processing">共 10 组</a-tag>
    </div>

    <a-alert
      type="info"
      show-icon
      message="滑块说明"
      description="滑块范围 0-9；越靠左表示左侧特征更重要，越靠右表示右侧特征更重要，中间值 4 表示同等重要。"
    />

    <a-alert
      class="consistency-box"
      :type="consistencyAlertType"
      show-icon
      :message="consistencyAlertMessage"
      :description="consistencyDescription"
    />

    <div class="pair-list">
      <div
        class="pair-row"
        :class="{
          'pair-row-next': currentEditableIndex === index,
          'pair-row-locked': isRowLocked(index),
        }"
        v-for="(pair, index) in pairs"
        :key="pair.key"
      >
        <div class="pair-left">{{ pair.leftLabel }}</div>
        <div class="pair-center">
          <a-slider
            :value="sliderDisplayValue(index)"
            :min="0"
            :max="9"
            :step="1"
            :disabled="isRowLocked(index)"
            @change="onSliderChange(index, $event)"
          />
          <div class="pair-hint">{{ preferenceText(pair, sliderValues[index]) }}</div>
          <div class="pair-range">{{ recommendationLabel(index) }}</div>
        </div>
        <div class="pair-right">{{ pair.rightLabel }}</div>
      </div>
    </div>

    <a-space>
      <a-button @click="goBack">返回需求列表</a-button>
      <a-button type="primary" :loading="submitting" :disabled="!isComplete || !consistencyMeta.passed" @click="submitAHP">提交并计算匹配</a-button>
    </a-space>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { getStudentMatchListApi } from '@/api/modules/match'

const route = useRoute()
const router = useRouter()
const submitting = ref(false)
const requirementId = route.params.requirementId
const DEFAULT_SLIDER_VALUE = 4
const RECOMMENDATION_SAMPLE_COUNT = 48

const AHP_PAIR_INDEXES = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 4],
]

const SLIDER_TO_SAATY = {
  0: 1 / 9,
  1: 1 / 7,
  2: 1 / 5,
  3: 1 / 3,
  4: 1,
  5: 3,
  6: 5,
  7: 7,
  8: 9,
  9: 9,
}

const AHP_RI_TABLE = {
  1: 0,
  2: 0,
  3: 0.58,
  4: 0.9,
  5: 1.12,
}

const criteriaLabels = {
  price_match: '价格匹配度',
  college_level: '院校层次',
  experience: '家教经验',
  time_match: '时间匹配度',
  service_rating: '服务评分',
}

const pairDefs = [
  ['price_match', 'college_level'],
  ['price_match', 'experience'],
  ['price_match', 'time_match'],
  ['price_match', 'service_rating'],
  ['college_level', 'experience'],
  ['college_level', 'time_match'],
  ['college_level', 'service_rating'],
  ['experience', 'time_match'],
  ['experience', 'service_rating'],
  ['time_match', 'service_rating'],
]

const pairs = pairDefs.map(([left, right]) => ({
  key: `${left}_${right}`,
  left,
  right,
  leftLabel: criteriaLabels[left],
  rightLabel: criteriaLabels[right],
}))

sessionStorage.removeItem(`ahp_${requirementId}`)
const sliderValues = ref(Array.from({ length: 10 }, () => null))
const fullRange = Array.from({ length: 10 }, (_, idx) => idx)
const recommendationSamples = buildRecommendationSamples(RECOMMENDATION_SAMPLE_COUNT)
const completedCount = computed(() => sliderValues.value.filter((item) => item !== null).length)
const isComplete = computed(() => completedCount.value === 10)
const currentEditableIndex = computed(() => {
  const firstNull = sliderValues.value.findIndex((item) => item === null)
  return firstNull >= 0 ? firstNull : 10
})

const normalizedValuesForCalc = computed(() =>
  sliderValues.value.map((item) => (item === null ? DEFAULT_SLIDER_VALUE : normalizeSliderValue(item))),
)

const consistencyMeta = computed(() => calculateAhpMeta(normalizedValuesForCalc.value))

const recommendationByIndex = computed(() =>
  pairDefs.map((_, index) => {
    if (isRowLocked(index)) {
      return {
        status: 'locked',
        values: [],
        label: '待解锁（请先完成上一组）',
        brief: '请先完成上一组',
      }
    }

    const currentValue = sliderValues.value[index]
    if (index !== currentEditableIndex.value) {
      if (currentValue === null || currentValue === undefined) {
        return {
          status: 'open',
          values: fullRange,
          label: '可自由选择 0-9',
          brief: '可自由选择 0-9',
        }
      }
      return {
        status: 'done',
        values: fullRange,
        label: '已打分，可回调修改',
        brief: '已打分，可回调修改',
      }
    }

    if (index === 0 && completedCount.value === 0) {
      return {
        status: 'free',
        values: fullRange,
        label: '首组可自由选择 0-9；极端值会提高后续调整难度',
        brief: '首组可自由选择 0-9',
      }
    }

    const feasibility = estimateFeasibilityByCandidate(sliderValues.value, index)
    const high = []
    const medium = []
    const low = []
    feasibility.forEach((score, candidate) => {
      if (score >= 0.6) high.push(candidate)
      else if (score >= 0.25) medium.push(candidate)
      else if (score > 0) low.push(candidate)
    })

    const preferredValues = high.length ? high : medium.length ? medium : low
    const preferredLabel = preferredValues.length ? compactRanges(preferredValues).join('，') : '0-9'
    const label = preferredValues.length
      ? `建议区间：${preferredLabel}（仅建议，可自由选择 0-9）`
      : '暂未得到稳定建议，可自由选择 0-9'

    return {
      status: 'suggest',
      values: preferredValues,
      label,
      brief: preferredValues.length ? `建议 ${preferredLabel}` : '可自由选择 0-9',
    }
  }),
)

const currentRecommendationBrief = computed(() => {
  if (currentEditableIndex.value >= pairs.length) return ''
  return recommendationByIndex.value[currentEditableIndex.value]?.brief || '可自由选择 0-9'
})

const consistencyAlertType = computed(() => {
  if (!isComplete.value) return 'info'
  return consistencyMeta.value.passed ? 'success' : 'warning'
})

const consistencyAlertMessage = computed(() => {
  if (!isComplete.value) {
    return `已完成 ${completedCount.value}/10 组评分，请按顺序继续`
  }
  if (consistencyMeta.value.passed) {
    return `当前一致性通过（CR=${formatCR(consistencyMeta.value.CR)}）`
  }
  return `当前一致性未通过（CR=${formatCR(consistencyMeta.value.CR)}）`
})

const consistencyDescription = computed(() => {
  if (!isComplete.value && currentEditableIndex.value < pairs.length) {
    const pair = pairs[currentEditableIndex.value]
    return `当前请完成第 ${currentEditableIndex.value + 1} 组：${pair.leftLabel} vs ${pair.rightLabel}。${currentRecommendationBrief.value}`
  }
  if (consistencyMeta.value.passed) {
    return '10 组评分已完成且通过一致性检验，可以提交计算匹配。'
  }
  return '10 组评分已完成，但 CR ≥ 0.1，请回调前面评分后再提交。'
})

function preferenceText(pair, value) {
  if (value === null || value === undefined) return '未打分'
  if (value === 4) return `${pair.leftLabel} 与 ${pair.rightLabel} 同等重要`
  if (value < 4) return `${pair.leftLabel} 更重要`
  return `${pair.rightLabel} 更重要`
}

function normalizeSliderValue(raw) {
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return DEFAULT_SLIDER_VALUE
  return Math.min(9, Math.max(0, Math.round(parsed)))
}

function buildAhpMatrix(values) {
  const size = 5
  const matrix = Array.from({ length: size }, () => Array.from({ length: size }, () => 1))
  AHP_PAIR_INDEXES.forEach(([rowIdx, colIdx], index) => {
    const ratio = SLIDER_TO_SAATY[normalizeSliderValue(values[index])]
    matrix[rowIdx][colIdx] = ratio
    matrix[colIdx][rowIdx] = 1 / ratio
  })
  return matrix
}

function powerMethodWeights(matrix, maxIter = 200) {
  const size = matrix.length
  let vector = Array.from({ length: size }, () => 1 / size)

  for (let iter = 0; iter < maxIter; iter += 1) {
    const nextVector = Array.from({ length: size }, (_, i) =>
      matrix[i].reduce((sum, value, j) => sum + value * vector[j], 0),
    )
    const total = nextVector.reduce((sum, item) => sum + item, 0)
    if (total <= 0) {
      vector = Array.from({ length: size }, () => 1 / size)
      break
    }

    const normalized = nextVector.map((item) => item / total)
    const diff = Math.max(...normalized.map((item, idx) => Math.abs(item - vector[idx])))
    vector = normalized
    if (diff < 1e-10) break
  }

  const aw = Array.from({ length: size }, (_, i) =>
    matrix[i].reduce((sum, value, j) => sum + value * vector[j], 0),
  )
  const lambdaMax = aw.reduce((sum, item, index) => sum + item / vector[index], 0) / size
  return { vector, lambdaMax }
}

function calculateAhpMeta(values) {
  const matrix = buildAhpMatrix(values)
  const size = matrix.length
  const { lambdaMax } = powerMethodWeights(matrix)

  const CI = size > 1 ? (lambdaMax - size) / (size - 1) : 0
  const RI = AHP_RI_TABLE[size] ?? 1.49
  const CR = RI === 0 ? 0 : CI / RI

  return {
    lambdaMax,
    CI,
    RI,
    CR,
    passed: CR < 0.1,
  }
}

function buildRecommendationSamples(sampleCount) {
  const samples = []
  let seed = 20260506
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  for (let idx = 0; idx < sampleCount; idx += 1) {
    const row = []
    for (let j = 0; j < 10; j += 1) {
      row.push(Math.floor(next() * 10))
    }
    samples.push(row)
  }
  return samples
}

function estimateFeasibilityByCandidate(values, sliderIndex) {
  const feasibility = new Map()
  for (let candidate = 0; candidate <= 9; candidate += 1) {
    let passCount = 0
    recommendationSamples.forEach((sample) => {
      const temp = values.map((item, idx) => {
        if (item === null || item === undefined) return sample[idx]
        return normalizeSliderValue(item)
      })
      temp[sliderIndex] = candidate
      if (calculateAhpMeta(temp).passed) {
        passCount += 1
      }
    })
    feasibility.set(candidate, passCount / recommendationSamples.length)
  }
  return feasibility
}

function compactRanges(values) {
  if (!values.length) return []
  const sorted = [...values].sort((a, b) => a - b)
  const ranges = []
  let start = sorted[0]
  let end = sorted[0]

  for (let idx = 1; idx < sorted.length; idx += 1) {
    if (sorted[idx] === end + 1) {
      end = sorted[idx]
      continue
    }
    ranges.push(start === end ? `${start}` : `${start}-${end}`)
    start = sorted[idx]
    end = sorted[idx]
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`)
  return ranges
}

function recommendationLabel(index) {
  return recommendationByIndex.value[index]?.label || '可自由选择 0-9'
}

function sliderDisplayValue(index) {
  const current = sliderValues.value[index]
  if (current === null || current === undefined) return null
  return normalizeSliderValue(current)
}

function isRowLocked(index) {
  return index > currentEditableIndex.value
}

function onSliderChange(index, rawValue) {
  if (isRowLocked(index)) return
  const normalized = normalizeSliderValue(rawValue)
  sliderValues.value[index] = normalized
}

function formatCR(value) {
  return Number(value || 0).toFixed(4)
}

function goBack() {
  router.push('/student/requirement/list')
}

async function submitAHP() {
  if (!isComplete.value) {
    message.warning(`请先按顺序完成 10 组评分（当前 ${completedCount.value}/10）`)
    return
  }
  if (!consistencyMeta.value.passed) {
    message.warning(`当前 CR=${formatCR(consistencyMeta.value.CR)}，请先调整到 CR<0.1`)
    return
  }
  submitting.value = true
  try {
    const normalizedValues = sliderValues.value.map((item) => normalizeSliderValue(item))
    const ahpComparisons = pairs.map((pair, idx) => ({
      left: pair.left,
      right: pair.right,
      value: Number(normalizedValues[idx]),
    }))
    const result = await getStudentMatchListApi(requirementId, { ahpComparisons })
    sessionStorage.setItem(`ahp_${requirementId}`, JSON.stringify(normalizedValues))
    sessionStorage.setItem(`match_${requirementId}`, JSON.stringify(result))
    message.success('匹配计算完成')
    router.push(`/student/match/${requirementId}`)
  } catch (error) {
    message.error(error?.message || '计算失败，请检查打分后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.ahp-page {
  animation: fade-up 300ms ease;
}

.ahp-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10px;
}

.ahp-header p {
  margin: 0;
  color: #5f738a;
}

.consistency-box {
  margin-top: 12px;
}

.pair-list {
  margin: 16px 0;
  display: grid;
  gap: 12px;
}

.pair-row {
  border: 1px solid #edf2f7;
  border-radius: 10px;
  padding: 10px;
  display: grid;
  grid-template-columns: 160px 1fr 160px;
  gap: 12px;
  align-items: center;
}

.pair-row-next {
  border-color: #f0b429;
  background: #fffaf0;
}

.pair-left,
.pair-right {
  font-weight: 600;
  color: #1f3f62;
}

.pair-right {
  text-align: right;
}

.pair-hint {
  margin-top: -2px;
  font-size: 12px;
  color: #60758f;
}

.pair-range {
  margin-top: 6px;
  font-size: 12px;
  color: #5f738a;
}

@media (max-width: 900px) {
  .pair-row {
    grid-template-columns: 1fr;
  }

  .pair-right {
    text-align: left;
  }
}
</style>
