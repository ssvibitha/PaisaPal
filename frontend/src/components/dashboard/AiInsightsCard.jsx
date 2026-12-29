import { useEffect, useMemo, useState } from 'react'
import { Bot, Loader2, Send } from 'lucide-react'
import { DEFAULT_BUDGET_SETTINGS } from '../../constants/finance'
import { useTransactions } from '../../context/TransactionContext'
import { sendFinancialCoachMessage } from '../../services/aiService'
import * as budgetService from '../../services/budgetService'
import * as emergencyFundService from '../../services/emergencyFundService'
import * as savingsGoalsService from '../../services/savingsGoalsService'
import { getMonthBounds, monthLabel, toISODate } from '../../utils/dates'

function sum(items) {
  return items.reduce((total, item) => total + (Number(item.amount) || 0), 0)
}

function createSnapshot(transactions, budgets, settings, goals, emergencyFund) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const today = toISODate()
  const currentBounds = getMonthBounds(year, month)
  const previousDate = new Date(year, month - 2, 1)
  const previousBounds = getMonthBounds(
    previousDate.getFullYear(),
    previousDate.getMonth() + 1,
  )
  const currentTransactions = transactions.filter(
    (item) => item.date >= currentBounds.start && item.date <= today,
  )
  const previousTransactions = transactions.filter(
    (item) => item.date >= previousBounds.start && item.date <= previousBounds.end,
  )
  const totalSpent = sum(currentTransactions)
  const daysElapsed = Math.max(1, Number(today.slice(8, 10)))
  const categoryBudget = Object.values(budgets).reduce(
    (total, amount) => total + (Number(amount) || 0),
    0,
  )

  return {
    period: {
      label: monthLabel(year, month),
      start: currentBounds.start,
      end: today,
      daysElapsed,
      totalDays: currentBounds.lastDay,
    },
    spending: {
      totalSpent,
      previousMonthSpent: sum(previousTransactions),
      previousMonthTransactionCount: previousTransactions.length,
      monthlyBudget: settings.monthlyLimit ?? categoryBudget,
      monthlyIncome: settings.monthlyIncome,
      monthlySavingsGoal: settings.savingsGoal,
      projectedMonthEnd: Math.round((totalSpent / daysElapsed) * currentBounds.lastDay),
      transactionCount: currentTransactions.length,
    },
    categoryBreakdown: Object.entries(budgets).map(([category, budget]) => ({
      category,
      budget: Number(budget) || 0,
      spent: sum(
        currentTransactions.filter((item) => item.category === category),
      ),
      previousSpent: sum(
        previousTransactions.filter((item) => item.category === category),
      ),
      transactionCount: currentTransactions.filter((item) => item.category === category).length,
    })),
    savingsGoals: goals.map((goal) => ({
      name: goal.name,
      targetAmount: goal.targetAmount,
      currentSavings: goal.currentSavings,
      targetDate: goal.targetDate,
      progressPercent: goal.targetAmount > 0
        ? Math.round((goal.currentSavings / goal.targetAmount) * 100)
        : 0,
    })),
    emergencyFund: {
      configured: Boolean(emergencyFund.configured),
      monthlyEssentialExpenses: emergencyFund.monthlyEssentialExpenses,
      targetMonths: emergencyFund.targetMonths,
      currentSavings: emergencyFund.currentSavings,
      monthlyContribution: emergencyFund.monthlyContribution,
    },
  }
}

export function AiInsightsCard() {
  const { transactions, budgets } = useTransactions()
  const [question, setQuestion] = useState('')
  const [reply, setReply] = useState(null)
  const [loading, setLoading] = useState(false)
  const [settings, setSettings] = useState(DEFAULT_BUDGET_SETTINGS)
  const [goals] = useState(() => savingsGoalsService.listSavingsGoals())
  const [emergencyFund] = useState(() => emergencyFundService.getEmergencyFund())

  useEffect(() => {
    let active = true
    budgetService
      .getBudgetSettings()
      .then((loaded) => {
        if (active) setSettings(loaded)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const snapshot = useMemo(
    () => createSnapshot(transactions, budgets, settings, goals, emergencyFund),
    [transactions, budgets, settings, goals, emergencyFund],
  )

  async function handleAsk(event) {
    event.preventDefault()
    const message = question.trim()
    if (!message || loading) return

    setLoading(true)
    setReply(null)
    const result = await sendFinancialCoachMessage({
      snapshot,
      message,
      history: [],
    })
    setLoading(false)

    if (result.ok) {
      setReply(result.answer)
      setQuestion('')
    } else {
      setReply(result.error)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Bot className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">PaisaPal AI Insights</h2>
          <p className="text-sm text-slate-500">Ask about this month using your latest PaisaPal data</p>
        </div>
      </div>
      <form onSubmit={handleAsk} className="mt-4 flex gap-2">
        <label htmlFor="ask-paisapal" className="sr-only">
          Ask PaisaPal
        </label>
        <input
          id="ask-paisapal"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask PaisaPal a follow-up question"
          disabled={loading}
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-700"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {loading ? 'Thinking...' : 'Ask'}
        </button>
      </form>
      {reply && <p className="mt-3 rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-800">{reply}</p>}
    </section>
  )
}
