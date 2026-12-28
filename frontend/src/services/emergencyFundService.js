import { EMERGENCY_COVERAGE_OPTIONS, STORAGE_KEYS } from '../constants/finance'
import { toISODate } from '../utils/dates'
import { readJson, writeJson } from './storage'

const DEFAULT_STATE = {
  configured: false,
  monthlyEssentialExpenses: 0,
  targetMonths: 6,
  currentSavings: 0,
  monthlyContribution: 0,
  updatedAt: null,
  transactions: [],
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_STATE }
  const targetMonths = EMERGENCY_COVERAGE_OPTIONS.includes(Number(raw.targetMonths))
    ? Number(raw.targetMonths)
    : 6
  return {
    configured: Boolean(raw.configured),
    monthlyEssentialExpenses: Math.max(0, Number(raw.monthlyEssentialExpenses) || 0),
    targetMonths,
    currentSavings: Math.max(0, Number(raw.currentSavings) || 0),
    monthlyContribution: Math.max(0, Number(raw.monthlyContribution) || 0),
    updatedAt: raw.updatedAt ?? null,
    transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
  }
}

function persist(nextState) {
  const withTimestamp = { ...nextState, updatedAt: new Date().toISOString() }
  writeJson(STORAGE_KEYS.emergencyFund, withTimestamp)
  return withTimestamp
}

export function getEmergencyFund() {
  return normalizeState(readJson(STORAGE_KEYS.emergencyFund, null))
}

export function saveEmergencyFundSetup({
  monthlyEssentialExpenses,
  currentSavings,
  targetMonths,
  monthlyContribution,
}) {
  const existing = getEmergencyFund()
  const expenses = Math.max(0, Math.round(Number(monthlyEssentialExpenses) || 0))
  const savings = Math.max(0, Math.round(Number(currentSavings) || 0))
  const months = EMERGENCY_COVERAGE_OPTIONS.includes(Number(targetMonths))
    ? Number(targetMonths)
    : 6

  const nextContribution =
    monthlyContribution !== undefined
      ? Math.max(0, Math.round(Number(monthlyContribution) || 0))
      : existing.monthlyContribution || Math.round((expenses * months) / 12 / 500) * 500

  let transactions = existing.transactions
  if (!existing.configured && transactions.length === 0 && savings > 0) {
    transactions = [
      {
        id: crypto.randomUUID(),
        type: 'initial',
        amount: savings,
        date: toISODate(),
        note: 'Starting emergency fund balance',
        balanceAfter: savings,
        createdAt: new Date().toISOString(),
      },
    ]
  } else if (existing.configured && savings !== existing.currentSavings) {
    const diff = savings - existing.currentSavings
    transactions = [
      {
        id: crypto.randomUUID(),
        type: diff > 0 ? 'contribution' : 'withdrawal',
        amount: Math.abs(diff),
        date: toISODate(),
        note: 'Balance adjusted in setup',
        balanceAfter: savings,
        createdAt: new Date().toISOString(),
      },
      ...transactions,
    ]
  }

  return persist({
    configured: true,
    monthlyEssentialExpenses: expenses,
    targetMonths: months,
    currentSavings: savings,
    monthlyContribution: nextContribution,
    transactions,
  })
}

export function saveMonthlyContribution(amount) {
  const existing = getEmergencyFund()
  return persist({
    ...existing,
    monthlyContribution: Math.max(0, Math.round(Number(amount) || 0)),
  })
}

export function addEmergencyContribution({ amount, date, note }) {
  const existing = getEmergencyFund()
  const value = Math.round(Number(amount) || 0)
  if (value <= 0) {
    throw new Error('Contribution amount must be greater than ₹0.')
  }

  const nextSavings = existing.currentSavings + value
  const entry = {
    id: crypto.randomUUID(),
    type: 'contribution',
    amount: value,
    date: date || toISODate(),
    note: note?.trim() || 'Added to emergency fund',
    balanceAfter: nextSavings,
    createdAt: new Date().toISOString(),
  }

  return persist({
    ...existing,
    currentSavings: nextSavings,
    transactions: [entry, ...existing.transactions],
  })
}

export function withdrawFromEmergencyFund({ amount, date, reason }) {
  const existing = getEmergencyFund()
  const value = Math.round(Number(amount) || 0)
  const trimmedReason = reason?.trim() || ''

  if (value <= 0) {
    throw new Error('Withdrawal amount must be greater than ₹0.')
  }
  if (value > existing.currentSavings) {
    throw new Error('Withdrawal cannot exceed your current emergency savings.')
  }
  if (!trimmedReason) {
    throw new Error('Please enter a reason for this withdrawal.')
  }

  const nextSavings = existing.currentSavings - value
  const entry = {
    id: crypto.randomUUID(),
    type: 'withdrawal',
    amount: value,
    date: date || toISODate(),
    note: trimmedReason,
    balanceAfter: nextSavings,
    createdAt: new Date().toISOString(),
  }

  return persist({
    ...existing,
    currentSavings: nextSavings,
    transactions: [entry, ...existing.transactions],
  })
}
