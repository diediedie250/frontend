import http from '@/api/http'
import { ENDPOINTS } from '@/api/endpoints'
import { isMockMode, readList, writeList } from '@/api/mockStorage'
import { getMockUsers } from '@/api/modules/auth'

const WALLET_KEY = 'mock_teacher_wallets'
const WITHDRAW_KEY = 'mock_teacher_withdraws'
const LEDGER_KEY = 'mock_teacher_ledgers'

function ensureWallet(teacherId) {
  const list = readList(WALLET_KEY, [])
  let wallet = list.find((item) => item.teacherId === teacherId)
  if (!wallet) {
    wallet = {
      teacherId,
      balance: 0,
      totalIncome: 0,
      totalWithdrawn: 0,
      updatedAt: new Date().toISOString(),
    }
    list.push(wallet)
    writeList(WALLET_KEY, list)
  }
  return wallet
}

function updateWallet(teacherId, updater) {
  const list = readList(WALLET_KEY, [])
  let idx = list.findIndex((item) => item.teacherId === teacherId)
  if (idx < 0) {
    list.push({
      teacherId,
      balance: 0,
      totalIncome: 0,
      totalWithdrawn: 0,
      updatedAt: new Date().toISOString(),
    })
    idx = list.length - 1
  }
  updater(list[idx])
  list[idx].updatedAt = new Date().toISOString()
  writeList(WALLET_KEY, list)
  return list[idx]
}

function pushLedger(payload) {
  const list = readList(LEDGER_KEY, [])
  list.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    createdAt: new Date().toISOString(),
    ...payload,
  })
  writeList(LEDGER_KEY, list)
}

export function settleMockAppointment(appointment) {
  if (appointment.status !== 'completed') return
  if (appointment.paymentStatus !== 'paid') return
  if (appointment.settledAt) return

  const amount = Number(appointment.paymentAmount || 0)
  updateWallet(appointment.teacherId, (wallet) => {
    wallet.balance += amount
    wallet.totalIncome += amount
  })
  pushLedger({
    teacherId: appointment.teacherId,
    ledgerType: 'income',
    amount,
    appointmentId: appointment.id,
    remark: `预约${appointment.id}授课完成自动结算`,
  })
  appointment.settledAt = new Date().toISOString()
}

export async function getTeacherWalletSummaryApi(teacherId) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.TEACHER_WALLET_SUMMARY)
  }
  const currentTeacherId = Number(teacherId || 0)
  const wallet = ensureWallet(currentTeacherId)
  const withdraws = readList(WITHDRAW_KEY, []).filter((item) => item.teacherId === currentTeacherId)
  const pendingWithdraw = withdraws
    .filter((item) => item.status === 'pending')
    .reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const ledgers = readList(LEDGER_KEY, []).filter((item) => item.teacherId === currentTeacherId).slice(0, 50)
  return {
    wallet,
    pendingWithdraw,
    availableBalance: Number(wallet.balance || 0) - pendingWithdraw,
    ledgers,
  }
}

export async function listTeacherWithdrawsApi(teacherId) {
  if (!isMockMode()) {
    return http.get(ENDPOINTS.TEACHER_WITHDRAW_LIST)
  }
  const currentTeacherId = Number(teacherId || 0)
  return readList(WITHDRAW_KEY, []).filter((item) => item.teacherId === currentTeacherId)
}

export async function applyTeacherWithdrawApi(payload) {
  if (!isMockMode()) {
    return http.post(ENDPOINTS.TEACHER_WITHDRAW_APPLY, payload)
  }
  const teacherId = Number(payload.teacherId || 0)
  const wallet = ensureWallet(teacherId)
  const list = readList(WITHDRAW_KEY, [])
  const pendingAmount = list
    .filter((item) => item.teacherId === teacherId && item.status === 'pending')
    .reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const amount = Number(payload.amount || 0)
  if (amount <= 0) throw new Error('提现金额必须大于 0')
  if (amount > Number(wallet.balance || 0) - pendingAmount) throw new Error('可提现余额不足')

  const item = {
    id: Date.now(),
    teacherId,
    amount,
    status: 'pending',
    note: payload.note || '',
    rejectReason: '',
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  list.unshift(item)
  writeList(WITHDRAW_KEY, list)
  return item
}

export function getTeacherWalletSnapshotForAdmin() {
  const users = getMockUsers()
  return readList(WITHDRAW_KEY, []).map((item) => {
    const user = users.find((userItem) => userItem.id === item.teacherId)
    return {
      ...item,
      teacherName: user?.nickname || user?.account || `老师${item.teacherId}`,
      teacherAccount: user?.account || '',
    }
  })
}

export function reviewMockWithdraw(payload) {
  const list = readList(WITHDRAW_KEY, [])
  const idx = list.findIndex((item) => item.id === payload.id)
  if (idx < 0) throw new Error('提现申请不存在')
  if (list[idx].status !== 'pending') throw new Error('该提现申请已处理')

  const item = list[idx]
  const reviewer = getMockUsers().find((user) => user.role === 'admin')

  if (payload.status === 'approved') {
    updateWallet(item.teacherId, (wallet) => {
      if (Number(wallet.balance || 0) < Number(item.amount || 0)) {
        throw new Error('余额不足，无法通过提现')
      }
      wallet.balance -= Number(item.amount || 0)
      wallet.totalWithdrawn += Number(item.amount || 0)
    })
    pushLedger({
      teacherId: item.teacherId,
      ledgerType: 'withdraw_approved',
      amount: -Number(item.amount || 0),
      withdrawalId: item.id,
      remark: '管理员审核通过提现',
    })
    item.status = 'approved'
    item.rejectReason = ''
  } else {
    item.status = 'rejected'
    item.rejectReason = payload.reason || payload.rejectReason || ''
    pushLedger({
      teacherId: item.teacherId,
      ledgerType: 'withdraw_rejected',
      amount: 0,
      withdrawalId: item.id,
      remark: `管理员驳回提现：${item.rejectReason}`,
    })
  }
  item.reviewedBy = reviewer?.id || null
  item.reviewedAt = new Date().toISOString()
  item.updatedAt = new Date().toISOString()
  writeList(WITHDRAW_KEY, list)
  return item
}
