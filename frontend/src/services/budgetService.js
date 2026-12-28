import { DEFAULT_BUDGETS, DEFAULT_BUDGET_SETTINGS, STORAGE_KEYS } from '../constants/finance'
import { readJson, writeJson } from './storage'

export async function getBudgets() {
  const stored = readJson(STORAGE_KEYS.budgets, null)
  if (!stored) {
    writeJson(STORAGE_KEYS.budgets, DEFAULT_BUDGETS)
    return { ...DEFAULT_BUDGETS }
  }
  return { ...DEFAULT_BUDGETS, ...stored }
}

export async function saveBudgets(budgets) {
  writeJson(STORAGE_KEYS.budgets, budgets)
  return budgets
}

export async function getBudgetSettings() {
  const stored = readJson(STORAGE_KEYS.budgetSettings, null)
  if (!stored || typeof stored !== 'object') {
    return { ...DEFAULT_BUDGET_SETTINGS }
  }
  return {
    monthlyLimit:
      stored.monthlyLimit === null || stored.monthlyLimit === undefined
        ? null
        : Math.max(0, Number(stored.monthlyLimit) || 0),
    savingsGoal: Math.max(0, Number(stored.savingsGoal) || 0),
    monthlyIncome: Math.max(0, Number(stored.monthlyIncome) || 0),
  }
}

export async function saveBudgetSettings(settings) {
  const normalized = {
    monthlyLimit:
      settings.monthlyLimit === null || settings.monthlyLimit === undefined || settings.monthlyLimit === ''
        ? null
        : Math.max(0, Number(settings.monthlyLimit) || 0),
    savingsGoal: Math.max(0, Number(settings.savingsGoal) || 0),
    monthlyIncome: Math.max(0, Number(settings.monthlyIncome) || 0),
  }
  writeJson(STORAGE_KEYS.budgetSettings, normalized)
  return normalized
}
