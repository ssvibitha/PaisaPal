import { CATEGORIES } from '../constants/finance'
import { getMonthBounds, getPreviousMonth } from './dates'
import { filterTransactions, sumAmounts } from './metrics'

export function getBudgetThreshold(percent) {
  if (percent >= 100) return 'over'
  if (percent >= 90) return 'high'
  if (percent >= 75) return 'caution'
  return 'ok'
}

export function getThresholdMeta(threshold) {
  switch (threshold) {
    case 'over':
      return {
        label: 'Over budget',
        badge: '100%+',
        barClass: 'bg-rose-600',
        textClass: 'text-rose-700',
        badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200',
      }
    case 'high':
      return {
        label: 'Near limit',
        badge: '90%+',
        barClass: 'bg-orange-500',
        textClass: 'text-orange-700',
        badgeClass: 'bg-orange-50 text-orange-700 ring-orange-200',
      }
    case 'caution':
      return {
        label: 'Approaching limit',
        badge: '75%+',
        barClass: 'bg-amber-500',
        textClass: 'text-amber-700',
        badgeClass: 'bg-amber-50 text-amber-700 ring-amber-200',
      }
    default:
      return {
        label: 'On track',
        badge: null,
        barClass: 'bg-teal-600',
        textClass: 'text-slate-500',
        badgeClass: 'bg-teal-50 text-teal-700 ring-teal-200',
      }
  }
}

export function getMonthProgress(year, month, now = new Date()) {
  const { start, end, lastDay } = getMonthBounds(year, month)
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return {
      status: 'past',
      start,
      end,
      totalDays: lastDay,
      daysElapsed: lastDay,
      daysRemaining: 0,
    }
  }

  if (year > currentYear || (year === currentYear && month > currentMonth)) {
    return {
      status: 'future',
      start,
      end,
      totalDays: lastDay,
      daysElapsed: 0,
      daysRemaining: lastDay,
    }
  }

  const daysElapsed = Math.min(Math.max(now.getDate(), 1), lastDay)
  return {
    status: 'current',
    start,
    end,
    totalDays: lastDay,
    daysElapsed,
    daysRemaining: Math.max(0, lastDay - daysElapsed),
  }
}

export function sumActiveCategoryBudgets(budgets) {
  return CATEGORIES.reduce((total, category) => {
    const amount = Number(budgets?.[category]) || 0
    return total + (amount > 0 ? amount : 0)
  }, 0)
}

export function computeCategoryBudgetRows(transactions, budgets, year, month, monthProgress) {
  const { start, end } = getMonthBounds(year, month)
  const prev = getPreviousMonth(year, month)
  const prevBounds = getMonthBounds(prev.year, prev.month)

  const currentTxns = filterTransactions(transactions, { start, end })
  const prevTxns = filterTransactions(transactions, {
    start: prevBounds.start,
    end: prevBounds.end,
  })

  return CATEGORIES.map((category) => {
    const allocated = Math.max(0, Number(budgets?.[category]) || 0)
    const matching = currentTxns.filter((item) => item.category === category)
    const spent = sumAmounts(matching)
    const prevSpent = sumAmounts(prevTxns.filter((item) => item.category === category))
    const remaining = allocated - spent
    const percent = allocated > 0 ? (spent / allocated) * 100 : 0
    const threshold = allocated > 0 ? getBudgetThreshold(percent) : 'ok'

    let projectedSpent = spent
    if (monthProgress.status === 'current' && monthProgress.daysElapsed > 0) {
      projectedSpent = (spent / monthProgress.daysElapsed) * monthProgress.totalDays
    } else if (monthProgress.status === 'future') {
      projectedSpent = 0
    }

    return {
      category,
      allocated,
      spent,
      prevSpent,
      count: matching.length,
      remaining,
      percent,
      threshold,
      projectedSpent,
    }
  })
}

export function computeSpendingForecast(totalSpent, overallBudget, monthProgress) {
  const { status, totalDays, daysElapsed, daysRemaining } = monthProgress

  if (status === 'future') {
    return {
      status,
      averageDaily: 0,
      projectedTotal: 0,
      projectedDelta: overallBudget,
      safeDailyBudget: daysRemaining > 0 ? overallBudget / daysRemaining : 0,
      isProjectedOver: false,
      totalDays,
      daysElapsed,
      daysRemaining,
    }
  }

  const effectiveDays = status === 'past' ? totalDays : Math.max(1, daysElapsed)
  const averageDaily = totalSpent / effectiveDays
  const projectedTotal = status === 'past' ? totalSpent : averageDaily * totalDays
  const projectedDelta = overallBudget - projectedTotal
  const remainingBudget = overallBudget - totalSpent
  const safeDailyBudget =
    daysRemaining > 0 ? Math.max(0, remainingBudget / daysRemaining) : 0

  return {
    status,
    averageDaily,
    projectedTotal,
    projectedDelta,
    safeDailyBudget,
    isProjectedOver: overallBudget > 0 && projectedTotal > overallBudget,
    totalDays,
    daysElapsed,
    daysRemaining,
  }
}

export function computeSavingsProgress({
  savingsGoal,
  monthlyIncome,
  overallBudget,
  totalSpent,
  projectedTotal,
}) {
  const goal = Math.max(0, Number(savingsGoal) || 0)
  const income = Math.max(0, Number(monthlyIncome) || 0)
  const usingIncome = income > 0
  const pool = usingIncome ? income : Math.max(0, Number(overallBudget) || 0)

  const actualSaved = pool - totalSpent
  const projectedSaved = pool - projectedTotal
  const rawPercent = goal > 0 ? (Math.max(0, actualSaved) / goal) * 100 : 0
  const percent = Math.max(0, rawPercent)
  const remainingToGoal = Math.max(0, goal - actualSaved)

  return {
    basis: usingIncome ? 'income' : 'budget',
    pool,
    goal,
    actualSaved,
    projectedSaved,
    percent,
    remainingToGoal,
    goalMet: goal > 0 && actualSaved >= goal,
    projectedOnTrack: goal > 0 && projectedSaved >= goal,
  }
}

export function getNextMonth(year, month) {
  if (month === 12) return { year: year + 1, month: 1 }
  return { year, month: month + 1 }
}
