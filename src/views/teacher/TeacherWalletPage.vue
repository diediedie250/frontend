<template>
  <div class="page-card">
    <h2 class="page-title">收入与提现</h2>
    <div class="toolbar">
      <a-button @click="loadData" :loading="loading">刷新</a-button>
    </div>

    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :md="12" :lg="6">
        <a-card><a-statistic title="账户余额" :value="wallet.balance" prefix="¥" /></a-card>
      </a-col>
      <a-col :xs="24" :md="12" :lg="6">
        <a-card><a-statistic title="累计收入" :value="wallet.totalIncome" prefix="¥" /></a-card>
      </a-col>
      <a-col :xs="24" :md="12" :lg="6">
        <a-card><a-statistic title="累计提现" :value="wallet.totalWithdrawn" prefix="¥" /></a-card>
      </a-col>
      <a-col :xs="24" :md="12" :lg="6">
        <a-card><a-statistic title="冻结提现中" :value="pendingWithdraw" prefix="¥" /></a-card>
      </a-col>
    </a-row>

    <a-card class="section" title="申请提现">
      <a-form layout="inline" :model="withdrawForm" @finish="submitWithdraw">
        <a-form-item label="金额(元)" name="amount" :rules="[{ required: true, message: '请输入金额' }]">
          <a-input-number v-model:value="withdrawForm.amount" :min="0.01" :precision="2" />
        </a-form-item>
        <a-form-item label="备注" name="note">
          <a-input v-model:value="withdrawForm.note" placeholder="可选备注" style="width: 280px" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" html-type="submit" :loading="withdrawing">提交提现申请</a-button>
        </a-form-item>
      </a-form>
      <p class="hint">可提现余额：¥ {{ availableBalance }}</p>
    </a-card>

    <a-card class="section" title="提现申请记录">
      <a-table :columns="withdrawColumns" :data-source="withdraws" row-key="id" :pagination="{ pageSize: 8 }">
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-card class="section" title="收支流水">
      <a-table :columns="ledgerColumns" :data-source="ledgers" row-key="id" :pagination="{ pageSize: 8 }" />
    </a-card>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { applyTeacherWithdrawApi, getTeacherWalletSummaryApi, listTeacherWithdrawsApi } from '@/api/modules/wallet'

const authStore = useAuthStore()
const loading = ref(false)
const withdrawing = ref(false)
const wallet = reactive({
  balance: 0,
  totalIncome: 0,
  totalWithdrawn: 0,
})
const pendingWithdraw = ref(0)
const availableBalance = ref(0)
const withdraws = ref([])
const ledgers = ref([])
const withdrawForm = reactive({
  amount: undefined,
  note: '',
})

const withdrawColumns = [
  { title: '申请ID', dataIndex: 'id', width: 120 },
  { title: '金额', dataIndex: 'amount', width: 120 },
  { title: '状态', dataIndex: 'status', width: 120 },
  { title: '驳回原因', dataIndex: 'rejectReason', ellipsis: true },
  { title: '申请时间', dataIndex: 'createdAt' },
]

const ledgerColumns = [
  { title: '流水ID', dataIndex: 'id', width: 120 },
  { title: '类型', dataIndex: 'ledgerType', width: 150 },
  { title: '金额', dataIndex: 'amount', width: 120 },
  { title: '说明', dataIndex: 'remark', ellipsis: true },
  { title: '时间', dataIndex: 'createdAt' },
]

function statusText(status) {
  const map = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回',
  }
  return map[status] || status
}

function statusColor(status) {
  if (status === 'approved') return 'success'
  if (status === 'rejected') return 'error'
  return 'processing'
}

async function loadData() {
  loading.value = true
  try {
    const [summary, list] = await Promise.all([
      getTeacherWalletSummaryApi(authStore.user?.id),
      listTeacherWithdrawsApi(authStore.user?.id),
    ])
    Object.assign(wallet, summary?.wallet || {})
    pendingWithdraw.value = Number(summary?.pendingWithdraw || 0)
    availableBalance.value = Number(summary?.availableBalance || 0)
    ledgers.value = summary?.ledgers || []
    withdraws.value = list || []
  } finally {
    loading.value = false
  }
}

async function submitWithdraw() {
  if (!withdrawForm.amount || Number(withdrawForm.amount) <= 0) {
    message.warning('请输入正确的提现金额')
    return
  }
  withdrawing.value = true
  try {
    await applyTeacherWithdrawApi({
      teacherId: authStore.user?.id,
      amount: Number(withdrawForm.amount),
      note: withdrawForm.note,
    })
    message.success('提现申请已提交，等待管理员审核')
    withdrawForm.amount = undefined
    withdrawForm.note = ''
    await loadData()
  } catch (error) {
    message.error(error?.message || '提交失败')
  } finally {
    withdrawing.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.section {
  margin-top: 16px;
}

.hint {
  margin: 12px 0 0;
  color: #595959;
}
</style>
