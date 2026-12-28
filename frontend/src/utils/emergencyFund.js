import { ESSENTIAL_CATEGORIES } from '../constants/finance'
import { getMonthBounds } from './dates'
import { filterTransactions, sumAmounts } from './metrics'

const MAX_PROJECTION_MONTHS = 36

export function computeEmergencyFundMetrics(fund, now = new Date()) {
  const monthlyEssentialExpenses = Math.max(0, Number(fund?.monthlyEssentialExpenses) || 0)
  const targetMonths = [3, 6, 9].includes(Number(fund?.targetMonths)) ? Number(fund.targetMonths) : 6
  const currentSavings = Math.max(0, Number(fund?.currentSavings) || 0)
  const monthlyContribution = Math.max(0, Number(fund?.monthlyContribution) || 0)

  const targetAmount = monthlyEssentialExpenses * targetMonths
  const remainingAmount = Math.max(0, targetAmount - currentSavings)
  const percentComplete = targetAmount > 0 ? (currentSavings / targetAmount) * 100 : 0
  const monthsCovered = monthlyEssentialExpenses > 0 ? currentSavings / monthlyEssentialExpenses : 0
  const isComplete = targetAmount > 0 && currentSavings >= targetAmount

  let estimatedMonths = null
  let estimatedDateLabel = 'Set a monthly contribution'

  if (isComplete) {
    estimatedMonths = 0
    estimatedDateLabel = 'Target reached'
  } else if (targetAmount > 0 && monthlyContribution > 0) {
    estimatedMonths = Math.ceil(remainingAmount / monthlyContribution)
    const targetDate = new Date(now.getFullYear(), now.getMonth() + estimatedMonths, 1)
    estimatedDateLabel = targetDate.toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    })
  }

  const projectionSeries = []
  if (targetAmount > 0) {
    const horizon = isComplete
      ? 6
      : estimatedMonths !== null
        ? Math.min(Math.max(estimatedMonths, 3), MAX_PROJECTION_MONTHS)
        : 12

    for (let offset = 0; offset <= horizon; offset += 1) {
      const pointDate = new Date(now.getFullYear(), now.getMonth() + offset, 1)
      const label =
        offset === 0
          ? 'Now'
          : pointDate.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
      const rawBalance = currentSavings + monthlyContribution * offset
      projectionSeries.push({
        label,
        monthOffset: offset,
        balance: Math.min(rawBalance, targetAmount * 1.05),
        rawBalance,
        target: targetAmount,
      })
    }
  }

  return {
    monthlyEssentialExpenses,
    targetMonths,
    targetAmount,
    currentSavings,
    remainingAmount,
    percentComplete,
    monthsCovered,
    monthlyContribution,
    isComplete,
    estimatedMonths,
    estimatedDateLabel,
    projectionTruncated: estimatedMonths !== null && estimatedMonths > MAX_PROJECTION_MONTHS,
    projectionSeries,
  }
}

export function summarizeSpendingForEmergencyFund(transactions, now = new Date()) {
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const { start, end } = getMonthBounds(year, month)
  const currentMonthTxns = filterTransactions(transactions, { start, end })

  const totalSpent = sumAmounts(currentMonthTxns)
  const essentialSpent = sumAmounts(
    currentMonthTxns.filter((item) => ESSENTIAL_CATEGORIES.includes(item.category)),
  )
  const discretionarySpent = Math.max(0, totalSpent - essentialSpent)

  const byCategory = new Map()
  currentMonthTxns.forEach((item) => {
    byCategory.set(item.category, (byCategory.get(item.category) || 0) + Number(item.amount))
  })
  const topCategories = [...byCategory.entries()]
    .map(([category, spent]) => ({ category, spent }))
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5)

  return {
    totalSpent,
    essentialSpent,
    discretionarySpent,
    topCategories,
    transactionCount: currentMonthTxns.length,
  }
}
