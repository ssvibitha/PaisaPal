import { CATEGORIES, SMALL_PURCHASE_LIMIT } from '../constants/finance'
import {
  daysInMonth,
  eachDay,
  getMonthBounds,
  getPreviousMonth,
  getWeekOfMonth,
  isFutureDate,
  toISODate,
} from './dates'

export function inRange(transaction, start, end) {
  return transaction.date >= start && transaction.date <= end
}

export function filterTransactions(transactions, { start, end, category } = {}) {
  return transactions.filter((item) => {
    if (start && item.date < start) return false
    if (end && item.date > end) return false
    if (category && item.category !== category) return false
    return true
  })
}

export function sumAmounts(transactions) {
  return transactions.reduce((total, item) => total + Number(item.amount), 0)
}

export function getOverview(transactions, { year, month, start, end }) {
  const current = filterTransactions(transactions, { start, end })
  const previous = getPreviousMonth(year, month)
  const prevBounds = getMonthBounds(previous.year, previous.month)
  const previousTxns = filterTransactions(transactions, {
    start: prevBounds.start,
    end: prevBounds.end,
  })

  const total = sumAmounts(current)
  const previousTotal = sumAmounts(previousTxns)
  const today = toISODate()
  const effectiveEnd = end < today ? end : today
  const daysElapsed = eachDay(start, effectiveEnd).filter((day) => !isFutureDate(day)).length || 1

  return {
    total,
    previousTotal,
    remainingBudget: 0,
    transactionCount: current.length,
    previousCount: previousTxns.length,
    averageDaily: total / daysElapsed,
    previousAverageDaily: previousTotal / daysInMonth(previous.year, previous.month),
  }
}

export function dailySpending(transactions, year, month) {
  const { start, end, lastDay } = getMonthBounds(year, month)
  const inMonth = filterTransactions(transactions, { start, end })
  const byDay = new Map()
  inMonth.forEach((item) => {
    byDay.set(item.date, (byDay.get(item.date) || 0) + Number(item.amount))
  })
  return Array.from({ length: lastDay }, (_, index) => {
    const day = String(index + 1).padStart(2, '0')
    const date = `${year}-${String(month).padStart(2, '0')}-${day}`
    return { date, day: index + 1, amount: byDay.get(date) || 0 }
  })
}

export function categorySpending(transactions, start, end) {
  const current = filterTransactions(transactions, { start, end })
  const total = sumAmounts(current)
  return CATEGORIES.map((category) => {
    const amount = sumAmounts(current.filter((item) => item.category === category))
    return {
      category,
      amount,
      percent: total === 0 ? 0 : (amount / total) * 100,
    }
  }).filter((item) => item.amount > 0)
}

export function weeklySpending(transactions, year, month) {
  const { start, end } = getMonthBounds(year, month)
  const current = filterTransactions(transactions, { start, end })
  const weeks = [1, 2, 3, 4, 5].map((week) => ({
    week: `Week ${week}`,
    weekNumber: week,
    amount: 0,
  }))
  current.forEach((item) => {
    const week = getWeekOfMonth(item.date)
    const bucket = weeks[week - 1]
    if (bucket) bucket.amount += Number(item.amount)
  })
  const filled = weeks.filter((item, index) => item.amount > 0 || index < 4)
  const highest = filled.reduce(
    (max, item) => (item.amount > max.amount ? item : max),
    filled[0] ?? { amount: 0 },
  )
  return { weeks: filled, highestWeek: highest?.weekNumber ?? null }
}

export function yearlySpending(transactions, year) {
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    const { start, end } = getMonthBounds(year, month)
    return {
      month,
      label: new Date(year, index, 1).toLocaleDateString('en-IN', { month: 'short' }),
      amount: sumAmounts(filterTransactions(transactions, { start, end })),
    }
  })
}

export function budgetUtilisation(transactions, budgets, start, end) {
  const current = filterTransactions(transactions, { start, end })
  return CATEGORIES.map((category) => {
    const allocated = Number(budgets[category]) || 0
    const spent = sumAmounts(current.filter((item) => item.category === category))
    const remaining = allocated - spent
    const percent = allocated === 0 ? 0 : (spent / allocated) * 100
    let status = 'ok'
    if (percent >= 100) status = 'over'
    else if (percent >= 80) status = 'warning'
    return { category, allocated, spent, remaining, percent, status }
  })
}

export function spendingInsights(transactions, start, end) {
  const current = filterTransactions(transactions, { start, end })
  if (current.length === 0) {
    return {
      highestExpense: null,
      topCategory: null,
      averageTransaction: 0,
      highestSpendingDay: null,
      noSpendDays: 0,
      smallPurchases: { count: 0, total: 0 },
      paymentMethods: [],
    }
  }

  const highestExpense = current.reduce((max, item) =>
    Number(item.amount) > Number(max.amount) ? item : max,
  )

  const categories = categorySpending(transactions, start, end)
  const topCategory = categories.reduce((max, item) =>
    item.amount > max.amount ? item : max,
  )

  const byDay = new Map()
  current.forEach((item) => {
    byDay.set(item.date, (byDay.get(item.date) || 0) + Number(item.amount))
  })
  let highestSpendingDay = { date: start, amount: 0 }
  byDay.forEach((amount, date) => {
    if (amount > highestSpendingDay.amount) {
      highestSpendingDay = { date, amount }
    }
  })

  const today = toISODate()
  const days = eachDay(start, end).filter((day) => day <= today)
  const noSpendDays = days.filter((day) => !byDay.has(day)).length

  const small = current.filter((item) => Number(item.amount) < SMALL_PURCHASE_LIMIT)

  const methodMap = new Map()
  current.forEach((item) => {
    methodMap.set(item.paymentMethod, (methodMap.get(item.paymentMethod) || 0) + Number(item.amount))
  })
  const paymentTotal = sumAmounts(current)
  const paymentMethods = [...methodMap.entries()]
    .map(([method, amount]) => ({
      method,
      amount,
      percent: paymentTotal === 0 ? 0 : (amount / paymentTotal) * 100,
    }))
    .sort((a, b) => b.amount - a.amount)

  return {
    highestExpense,
    topCategory,
    averageTransaction: sumAmounts(current) / current.length,
    highestSpendingDay,
    noSpendDays,
    smallPurchases: { count: small.length, total: sumAmounts(small) },
    paymentMethods,
  }
}
