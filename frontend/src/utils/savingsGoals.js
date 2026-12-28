import { parseISODate, toISODate } from './dates'

const MS_PER_DAY = 86_400_000
const AVG_DAYS_PER_MONTH = 30.4375

export function getDefaultGoalDate(monthsAhead = 6, now = new Date()) {
  const future = new Date(now.getFullYear(), now.getMonth() + monthsAhead, now.getDate())
  return toISODate(future)
}

function estimateMonthlySavingsRate(goal, now) {
  const activity = (goal.contributions ?? []).filter(
    (entry) => entry.type === 'deposit' || entry.type === 'withdrawal',
  )
  if (activity.length === 0) return 0

  const netSaved = activity.reduce(
    (total, entry) => total + (entry.type === 'deposit' ? Number(entry.amount) : -Number(entry.amount)),
    0,
  )
  if (netSaved <= 0) return 0

  const earliestDate = activity.reduce((earliest, entry) => {
    const parsed = parseISODate(entry.date)
    return parsed < earliest ? parsed : earliest
  }, now)

  const elapsedDays = Math.max(0, (now.getTime() - earliestDate.getTime()) / MS_PER_DAY)
  const elapsedMonths = Math.max(1, elapsedDays / AVG_DAYS_PER_MONTH)
  return netSaved / elapsedMonths
}

export function computeGoalMetrics(goal, now = new Date()) {
  const targetAmount = Math.max(0, Number(goal.targetAmount) || 0)
  const currentSavings = Math.max(0, Number(goal.currentSavings) || 0)
  const remainingAmount = Math.max(0, targetAmount - currentSavings)
  const percentComplete = targetAmount > 0 ? (currentSavings / targetAmount) * 100 : 0
  const isComplete = targetAmount > 0 && currentSavings >= targetAmount

  const todayISO = toISODate(now)
  const isOverdue = !isComplete && Boolean(goal.targetDate) && goal.targetDate < todayISO

  let daysUntilDeadline = 0
  let monthsUntilDeadline = 0
  let monthlyRequired = 0

  if (!isComplete && goal.targetDate) {
    const deadlineDate = parseISODate(goal.targetDate)
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    daysUntilDeadline = Math.max(0, Math.round((deadlineDate.getTime() - todayStart.getTime()) / MS_PER_DAY))

    if (isOverdue || daysUntilDeadline === 0) {
      monthsUntilDeadline = 0
      monthlyRequired = remainingAmount
    } else {
      monthsUntilDeadline = Math.max(1, Math.ceil(daysUntilDeadline / AVG_DAYS_PER_MONTH))
      monthlyRequired = remainingAmount / monthsUntilDeadline
    }
  }

  const currentMonthlyRate = estimateMonthlySavingsRate(goal, now)

  let estimatedMonths = null
  let estimatedCompletionLabel = 'Add a deposit to estimate'
  let onTrackForDeadline = null

  if (isComplete) {
    estimatedMonths = 0
    estimatedCompletionLabel = 'Goal achieved'
    onTrackForDeadline = true
  } else if (currentMonthlyRate > 0) {
    estimatedMonths = Math.ceil(remainingAmount / currentMonthlyRate)
    const etaDate = new Date(now.getFullYear(), now.getMonth() + estimatedMonths, 1)
    estimatedCompletionLabel = etaDate.toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    })
    if (goal.targetDate) {
      const deadlineDate = parseISODate(goal.targetDate)
      onTrackForDeadline = etaDate <= deadlineDate
    }
  }

  return {
    targetAmount,
    currentSavings,
    remainingAmount,
    percentComplete,
    isComplete,
    isOverdue,
    daysUntilDeadline,
    monthsUntilDeadline,
    monthlyRequired,
    currentMonthlyRate,
    estimatedMonths,
    estimatedCompletionLabel,
    onTrackForDeadline,
  }
}

export function computeGoalsSummary(goals, now = new Date()) {
  return goals.reduce(
    (acc, goal) => {
      const m = computeGoalMetrics(goal, now)
      acc.totalTarget += m.targetAmount
      acc.totalSaved += m.currentSavings
      acc.totalRemaining += m.remainingAmount
      if (!m.isComplete) {
        acc.totalMonthlyRequired += m.monthlyRequired
      } else {
        acc.completedCount += 1
      }
      return acc
    },
    {
      totalTarget: 0,
      totalSaved: 0,
      totalRemaining: 0,
      totalMonthlyRequired: 0,
      completedCount: 0,
    },
  )
}
