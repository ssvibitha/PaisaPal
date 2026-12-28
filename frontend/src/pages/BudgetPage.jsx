import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ChevronLeft, ChevronRight, PlusCircle } from 'lucide-react'
import { BudgetAiAdvisor } from '../components/budget/BudgetAiAdvisor'
import { CategoryBudgetsCard } from '../components/budget/CategoryBudgetsCard'
import { OverallBudgetCard } from '../components/budget/OverallBudgetCard'
import { SavingsGoalCard } from '../components/budget/SavingsGoalCard'
import { SpendingForecastCard } from '../components/budget/SpendingForecastCard'
import { DEFAULT_BUDGET_SETTINGS } from '../constants/finance'
import { useToast } from '../context/ToastContext'
import { useTransactions } from '../context/TransactionContext'
import * as budgetService from '../services/budgetService'
import {
  computeCategoryBudgetRows,
  computeSavingsProgress,
  computeSpendingForecast,
  getBudgetThreshold,
  getMonthProgress,
  getNextMonth,
  sumActiveCategoryBudgets,
} from '../utils/budget'
import { getPreviousMonth, monthLabel } from '../utils/dates'
import { filterTransactions, sumAmounts } from '../utils/metrics'
import { formatINR } from '../utils/format'

const now = new Date()

export function BudgetPage() {
  const { transactions, budgets, loading, error, updateBudgets } = useTransactions()
  const toast = useToast()

  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [settings, setSettings] = useState(DEFAULT_BUDGET_SETTINGS)
  const [settingsLoading, setSettingsLoading] = useState(true)
  const [settingsError, setSettingsError] = useState(null)

  useEffect(() => {
    let active = true
    async function loadSettings() {
      try {
        const loaded = await budgetService.getBudgetSettings()
        if (active) setSettings(loaded)
      } catch (err) {
        if (active) setSettingsError(err.message || 'Failed to load budget settings.')
      } finally {
        if (active) setSettingsLoading(false)
      }
    }
    loadSettings()
    return () => {
      active = false
    }
  }, [])

  const currentMonthLabel = monthLabel(year, month)
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1

  const monthProgress = useMemo(() => getMonthProgress(year, month), [year, month])

  const monthTransactions = useMemo(
    () =>
      filterTransactions(transactions, {
        start: monthProgress.start,
        end: monthProgress.end,
      }),
    [transactions, monthProgress.start, monthProgress.end],
  )

  const totalSpent = useMemo(() => sumAmounts(monthTransactions), [monthTransactions])
  const categorySum = useMemo(() => sumActiveCategoryBudgets(budgets), [budgets])
  const overallBudget = settings.monthlyLimit ?? categorySum

  const categoryRows = useMemo(
    () => computeCategoryBudgetRows(transactions, budgets, year, month, monthProgress),
    [transactions, budgets, year, month, monthProgress],
  )

  const forecast = useMemo(
    () => computeSpendingForecast(totalSpent, overallBudget, monthProgress),
    [totalSpent, overallBudget, monthProgress],
  )

  const savings = useMemo(
    () =>
      computeSavingsProgress({
        savingsGoal: settings.savingsGoal,
        monthlyIncome: settings.monthlyIncome,
        overallBudget,
        totalSpent,
        projectedTotal: forecast.projectedTotal,
      }),
    [settings.savingsGoal, settings.monthlyIncome, overallBudget, totalSpent, forecast.projectedTotal],
  )

  const warningSummary = useMemo(() => {
    const over = categoryRows.filter((row) => row.threshold === 'over')
    const high = categoryRows.filter((row) => row.threshold === 'high')
    const caution = categoryRows.filter((row) => row.threshold === 'caution')
    const overallThreshold = overallBudget > 0 ? getBudgetThreshold((totalSpent / overallBudget) * 100) : 'ok'
    return {
      over,
      high,
      caution,
      overallThreshold,
      hasAny: over.length > 0 || high.length > 0 || caution.length > 0 || overallThreshold !== 'ok',
    }
  }, [categoryRows, overallBudget, totalSpent])

  const persistSettings = useCallback(
    async (patch) => {
      const next = { ...settings, ...patch }
      const saved = await budgetService.saveBudgetSettings(next)
      setSettings(saved)
      return saved
    },
    [settings],
  )

  const handleSaveOverallLimit = useCallback(
    async (limit) => {
      await persistSettings({ monthlyLimit: limit })
      toast.success(`Overall monthly budget set to ${formatINR(limit)}.`)
    },
    [persistSettings, toast],
  )

  const handleMatchCategories = useCallback(async () => {
    await persistSettings({ monthlyLimit: categorySum })
    toast.success(`Overall limit matched to ${formatINR(categorySum)}.`)
  }, [persistSettings, categorySum, toast])

  const handleSaveSavingsSettings = useCallback(
    async (patch) => {
      await persistSettings(patch)
      toast.success('Savings goal updated.')
    },
    [persistSettings, toast],
  )

  const handleSaveCategoryBudget = useCallback(
    async (category, amount) => {
      await updateBudgets({ ...budgets, [category]: amount })
      toast.success(`${category} budget set to ${formatINR(amount)}.`)
    },
    [budgets, updateBudgets, toast],
  )

  const handleDeleteCategoryBudget = useCallback(
    async (category) => {
      // Persist 0 rather than deleting the key so DEFAULT_BUDGETS does not restore it on reload.
      await updateBudgets({ ...budgets, [category]: 0 })
      toast.info(`${category} budget removed.`)
    },
    [budgets, updateBudgets, toast],
  )

  const handleApplyAllAi = useCallback(
    async (recommendations, overallSuggestedBudget) => {
      const nextBudgets = { ...budgets }
      recommendations.forEach((rec) => {
        nextBudgets[rec.category] = rec.suggestedBudget
      })
      await updateBudgets(nextBudgets)
      if (overallSuggestedBudget) {
        await persistSettings({ monthlyLimit: overallSuggestedBudget })
      }
      toast.success('Applied all AI budget recommendations.')
    },
    [budgets, updateBudgets, persistSettings, toast],
  )

  function goPrevMonth() {
    const prev = getPreviousMonth(year, month)
    setYear(prev.year)
    setMonth(prev.month)
  }

  function goNextMonth() {
    const next = getNextMonth(year, month)
    setYear(next.year)
    setMonth(next.month)
  }

  function goCurrentMonth() {
    setYear(now.getFullYear())
    setMonth(now.getMonth() + 1)
  }

  if (loading || settingsLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-52 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-52 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      </div>
    )
  }

  if (error || settingsError) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <h1 className="text-lg font-semibold text-rose-800">Could not load budgets</h1>
        <p className="mt-1 text-sm text-rose-700">{error || settingsError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-xl bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800"
        >
          Reload page
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">Budget management</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Plan your month
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live budget tracking, month-end forecasts, savings targets, and Sarvam 105B recommendations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[132px] px-2 text-center text-sm font-medium text-slate-800">
              {currentMonthLabel}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={goCurrentMonth}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              This month
            </button>
          )}
          <Link
            to="/expenses/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <PlusCircle className="h-4 w-4" />
            Add expense
          </Link>
        </div>
      </header>

      {warningSummary.hasAny && (
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${
            warningSummary.over.length > 0 || warningSummary.overallThreshold === 'over'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : warningSummary.high.length > 0 || warningSummary.overallThreshold === 'high'
                ? 'border-orange-200 bg-orange-50 text-orange-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-0.5">
            {warningSummary.overallThreshold === 'over' && (
              <p className="font-medium">
                Overall monthly budget exceeded by {formatINR(totalSpent - overallBudget)}.
              </p>
            )}
            {warningSummary.overallThreshold === 'high' && (
              <p className="font-medium">
                Overall monthly budget has passed 90% ({Math.round((totalSpent / overallBudget) * 100)}% used).
              </p>
            )}
            {warningSummary.overallThreshold === 'caution' && (
              <p className="font-medium">
                Overall monthly budget has passed 75% ({Math.round((totalSpent / overallBudget) * 100)}% used).
              </p>
            )}
            {warningSummary.over.length > 0 && (
              <p>
                <strong>Exceeded (100%+):</strong>{' '}
                {warningSummary.over.map((row) => row.category).join(', ')}
              </p>
            )}
            {warningSummary.high.length > 0 && (
              <p>
                <strong>Near limit (90%+):</strong>{' '}
                {warningSummary.high.map((row) => row.category).join(', ')}
              </p>
            )}
            {warningSummary.caution.length > 0 && (
              <p>
                <strong>Approaching limit (75%+):</strong>{' '}
                {warningSummary.caution.map((row) => row.category).join(', ')}
              </p>
            )}
          </div>
        </div>
      )}

      {monthTransactions.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-4">
          <div>
            <p className="text-sm font-medium text-slate-800">
              No expenses logged for {currentMonthLabel}
            </p>
            <p className="text-xs text-slate-500">
              Budgets are ready — spending, forecasts, and savings update live as soon as you add an expense.
            </p>
          </div>
          <Link
            to="/expenses/new"
            className="text-sm font-medium text-teal-700 hover:text-teal-800 hover:underline"
          >
            Log your first expense →
          </Link>
        </div>
      )}

      <OverallBudgetCard
        overallBudget={overallBudget}
        categorySum={categorySum}
        totalSpent={totalSpent}
        monthLabelText={currentMonthLabel}
        onSaveLimit={handleSaveOverallLimit}
        onMatchCategories={handleMatchCategories}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <SpendingForecastCard
          forecast={forecast}
          overallBudget={overallBudget}
          totalSpent={totalSpent}
        />
        <SavingsGoalCard
          savings={savings}
          monthlyIncome={settings.monthlyIncome}
          onSaveSettings={handleSaveSavingsSettings}
        />
      </div>

      <BudgetAiAdvisor
        monthLabelText={currentMonthLabel}
        monthProgress={monthProgress}
        overallBudget={overallBudget}
        totalSpent={totalSpent}
        projectedMonthEnd={forecast.projectedTotal}
        savingsGoal={settings.savingsGoal}
        monthlyIncome={settings.monthlyIncome}
        rows={categoryRows}
        onApplyCategoryBudget={handleSaveCategoryBudget}
        onApplyOverallBudget={handleSaveOverallLimit}
        onApplyAll={handleApplyAllAi}
      />

      <CategoryBudgetsCard
        rows={categoryRows}
        monthProgress={monthProgress}
        onSaveCategoryBudget={handleSaveCategoryBudget}
        onDeleteCategoryBudget={handleDeleteCategoryBudget}
      />
    </div>
  )
}
