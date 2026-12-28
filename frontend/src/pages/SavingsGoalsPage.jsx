import { useEffect, useMemo, useState } from 'react'
import { IndianRupee, Plus, Target, TrendingUp, Wallet } from 'lucide-react'
import { GoalCard } from '../components/savings/GoalCard'
import { GoalFormModal } from '../components/savings/GoalFormModal'
import { SavingsGoalsAiAdvisor } from '../components/savings/SavingsGoalsAiAdvisor'
import { DEFAULT_BUDGET_SETTINGS } from '../constants/finance'
import { useToast } from '../context/ToastContext'
import { useTransactions } from '../context/TransactionContext'
import { getBudgetSettings } from '../services/budgetService'
import * as savingsGoalsService from '../services/savingsGoalsService'
import { sumActiveCategoryBudgets } from '../utils/budget'
import { getMonthBounds } from '../utils/dates'
import { formatINR, formatPercent } from '../utils/format'
import { filterTransactions, sumAmounts } from '../utils/metrics'
import { computeGoalMetrics, computeGoalsSummary } from '../utils/savingsGoals'

export function SavingsGoalsPage() {
  const { transactions, budgets } = useTransactions()
  const toast = useToast()

  const [goals, setGoals] = useState(() => savingsGoalsService.listSavingsGoals())
  const [budgetSettings, setBudgetSettings] = useState(DEFAULT_BUDGET_SETTINGS)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)

  useEffect(() => {
    let active = true
    getBudgetSettings()
      .then((loaded) => {
        if (active) setBudgetSettings(loaded)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const goalsWithMetrics = useMemo(
    () => goals.map((goal) => ({ goal, metrics: computeGoalMetrics(goal) })),
    [goals],
  )

  const summary = useMemo(() => computeGoalsSummary(goals), [goals])
  const overallPercent =
    summary.totalTarget > 0 ? (summary.totalSaved / summary.totalTarget) * 100 : 0

  const spendingContext = useMemo(() => {
    const now = new Date()
    const { start, end } = getMonthBounds(now.getFullYear(), now.getMonth() + 1)
    const monthTxns = filterTransactions(transactions, { start, end })
    const byCategory = new Map()
    monthTxns.forEach((item) => {
      byCategory.set(item.category, (byCategory.get(item.category) || 0) + Number(item.amount))
    })
    const topCategories = [...byCategory.entries()]
      .map(([category, spent]) => ({ category, spent }))
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 5)
    return {
      recentMonthSpent: sumAmounts(monthTxns),
      topCategories,
    }
  }, [transactions])

  const overallBudget = useMemo(() => {
    const categorySum = sumActiveCategoryBudgets(budgets)
    return budgetSettings.monthlyLimit ?? categorySum
  }, [budgetSettings.monthlyLimit, budgets])

  function openCreateModal() {
    setEditingGoal(null)
    setModalOpen(true)
  }

  function openEditModal(goal) {
    setEditingGoal(goal)
    setModalOpen(true)
  }

  function handleSaveGoal(values) {
    if (editingGoal) {
      setGoals(savingsGoalsService.updateSavingsGoal(editingGoal.id, values))
      toast.success(`Updated "${values.name}".`)
    } else {
      setGoals(savingsGoalsService.createSavingsGoal(values))
      toast.success(`Created savings goal "${values.name}".`)
    }
    setModalOpen(false)
    setEditingGoal(null)
  }

  function handleDeleteGoal(id) {
    setGoals(savingsGoalsService.deleteSavingsGoal(id))
    toast.info('Savings goal deleted.')
  }

  function handleAddMoney(id, payload) {
    setGoals(savingsGoalsService.addMoneyToGoal(id, payload))
    toast.success(`Added ${formatINR(payload.amount)} to goal.`)
  }

  function handleWithdrawMoney(id, payload) {
    setGoals(savingsGoalsService.withdrawMoneyFromGoal(id, payload))
    toast.info(`Withdrew ${formatINR(payload.amount)} from goal.`)
  }

  const summaryCards = [
    {
      label: 'Total target',
      value: formatINR(summary.totalTarget),
      hint: `${goals.length} goal${goals.length === 1 ? '' : 's'} tracked`,
      icon: Target,
    },
    {
      label: 'Total saved',
      value: formatINR(summary.totalSaved),
      hint: `${formatPercent(Math.min(overallPercent, 999), 0)} funded`,
      icon: Wallet,
    },
    {
      label: 'Remaining',
      value: formatINR(summary.totalRemaining),
      hint: `${summary.completedCount} completed`,
      icon: IndianRupee,
    },
    {
      label: 'Monthly needed',
      value: formatINR(summary.totalMonthlyRequired, { fractionDigits: 0 }),
      hint: 'Across active goals',
      icon: TrendingUp,
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">Savings goals</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Save with a deadline
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Track milestones in ₹, see what to put aside each month, and get Sarvam 105B saving ideas. Stored locally on this device.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          New goal
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon
          return (
            <article
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <p className="text-sm text-slate-500">{card.label}</p>
                <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{card.hint}</p>
            </article>
          )
        })}
      </section>

      {goals.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">Overall goal progress</span>
            <span className="text-slate-500">
              {formatINR(summary.totalSaved)} / {formatINR(summary.totalTarget)} (
              {formatPercent(Math.min(overallPercent, 999), 1)})
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300"
              style={{ width: `${Math.min(Math.max(overallPercent, 0), 100)}%` }}
            />
          </div>
        </section>
      )}

      {goalsWithMetrics.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Target className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">No savings goals yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Create your first goal — like a laptop, vacation, or tuition fee — to track progress and monthly savings needed.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            Create your first goal
          </button>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goalsWithMetrics.map(({ goal, metrics }) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              metrics={metrics}
              onEdit={openEditModal}
              onDelete={handleDeleteGoal}
              onAddMoney={handleAddMoney}
              onWithdrawMoney={handleWithdrawMoney}
            />
          ))}
        </section>
      )}

      <SavingsGoalsAiAdvisor
        goalsWithMetrics={goalsWithMetrics}
        budgetSettings={budgetSettings}
        overallBudget={overallBudget}
        recentMonthSpent={spendingContext.recentMonthSpent}
        topCategories={spendingContext.topCategories}
      />

      <GoalFormModal
        open={modalOpen}
        initialGoal={editingGoal}
        onSave={handleSaveGoal}
        onClose={() => {
          setModalOpen(false)
          setEditingGoal(null)
        }}
      />
    </div>
  )
}
