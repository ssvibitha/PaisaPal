import { STORAGE_KEYS } from '../constants/finance'
import { toISODate } from '../utils/dates'
import { readJson, writeJson } from './storage'

function loadGoals() {
  const stored = readJson(STORAGE_KEYS.savingsGoals, [])
  return Array.isArray(stored) ? stored : []
}

function persistGoals(goals) {
  writeJson(STORAGE_KEYS.savingsGoals, goals)
  return goals
}

export function listSavingsGoals() {
  return loadGoals()
}

export function createSavingsGoal({ name, targetAmount, currentSavings, targetDate }) {
  const trimmedName = name.trim()
  const target = Math.round(Number(targetAmount) || 0)
  const savings = Math.max(0, Math.round(Number(currentSavings) || 0))
  const now = new Date().toISOString()

  if (!trimmedName) throw new Error('Enter a name for this goal.')
  if (target <= 0) throw new Error('Target amount must be greater than ₹0.')
  if (!targetDate) throw new Error('Choose a target date.')

  const contributions =
    savings > 0
      ? [
          {
            id: crypto.randomUUID(),
            type: 'initial',
            amount: savings,
            date: toISODate(),
            note: 'Starting savings',
            createdAt: now,
          },
        ]
      : []

  const goal = {
    id: crypto.randomUUID(),
    name: trimmedName,
    targetAmount: target,
    currentSavings: savings,
    targetDate,
    contributions,
    createdAt: now,
    updatedAt: now,
  }

  return persistGoals([goal, ...loadGoals()])
}

export function updateSavingsGoal(id, { name, targetAmount, currentSavings, targetDate }) {
  const goals = loadGoals()
  const index = goals.findIndex((item) => item.id === id)
  if (index === -1) throw new Error('Savings goal not found.')

  const trimmedName = name.trim()
  const target = Math.round(Number(targetAmount) || 0)
  const savings = Math.max(0, Math.round(Number(currentSavings) || 0))
  const now = new Date().toISOString()

  if (!trimmedName) throw new Error('Enter a name for this goal.')
  if (target <= 0) throw new Error('Target amount must be greater than ₹0.')
  if (!targetDate) throw new Error('Choose a target date.')

  const existing = goals[index]
  let contributions = Array.isArray(existing.contributions) ? existing.contributions : []

  if (savings !== existing.currentSavings) {
    const diff = savings - existing.currentSavings
    contributions = [
      {
        id: crypto.randomUUID(),
        type: diff > 0 ? 'deposit' : 'withdrawal',
        amount: Math.abs(diff),
        date: toISODate(),
        note: 'Balance edited',
        createdAt: now,
      },
      ...contributions,
    ]
  }

  const next = [...goals]
  next[index] = {
    ...existing,
    name: trimmedName,
    targetAmount: target,
    currentSavings: savings,
    targetDate,
    contributions,
    updatedAt: now,
  }
  return persistGoals(next)
}

export function deleteSavingsGoal(id) {
  return persistGoals(loadGoals().filter((item) => item.id !== id))
}

export function addMoneyToGoal(id, { amount, note }) {
  const goals = loadGoals()
  const index = goals.findIndex((item) => item.id === id)
  if (index === -1) throw new Error('Savings goal not found.')

  const value = Math.round(Number(amount) || 0)
  if (value <= 0) throw new Error('Amount must be greater than ₹0.')

  const existing = goals[index]
  const now = new Date().toISOString()
  const entry = {
    id: crypto.randomUUID(),
    type: 'deposit',
    amount: value,
    date: toISODate(),
    note: note?.trim() || 'Added to goal',
    createdAt: now,
  }

  const next = [...goals]
  next[index] = {
    ...existing,
    currentSavings: existing.currentSavings + value,
    contributions: [entry, ...(existing.contributions ?? [])],
    updatedAt: now,
  }
  return persistGoals(next)
}

export function withdrawMoneyFromGoal(id, { amount, note }) {
  const goals = loadGoals()
  const index = goals.findIndex((item) => item.id === id)
  if (index === -1) throw new Error('Savings goal not found.')

  const value = Math.round(Number(amount) || 0)
  const existing = goals[index]

  if (value <= 0) throw new Error('Amount must be greater than ₹0.')
  if (value > existing.currentSavings) {
    throw new Error('Cannot withdraw more than the amount saved in this goal.')
  }

  const now = new Date().toISOString()
  const entry = {
    id: crypto.randomUUID(),
    type: 'withdrawal',
    amount: value,
    date: toISODate(),
    note: note?.trim() || 'Withdrawn from goal',
    createdAt: now,
  }

  const next = [...goals]
  next[index] = {
    ...existing,
    currentSavings: existing.currentSavings - value,
    contributions: [entry, ...(existing.contributions ?? [])],
    updatedAt: now,
  }
  return persistGoals(next)
}
