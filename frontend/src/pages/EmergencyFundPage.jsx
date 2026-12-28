import { useEffect, useMemo, useState } from 'react'
import { Pencil } from 'lucide-react'
import { ContributionPlannerCard } from '../components/emergency/ContributionPlannerCard'
import { EmergencyAiAdvisor } from '../components/emergency/EmergencyAiAdvisor'
import { EmergencyFundSetupForm } from '../components/emergency/EmergencyFundSetupForm'
import { EmergencyProgressDashboard } from '../components/emergency/EmergencyProgressDashboard'
import { FundActivityCard } from '../components/emergency/FundActivityCard'
import { DEFAULT_BUDGET_SETTINGS } from '../constants/finance'
import { useToast } from '../context/ToastContext'
import { useTransactions } from '../context/TransactionContext'
import { getBudgetSettings } from '../services/budgetService'
import * as emergencyFundService from '../services/emergencyFundService'
import { sumActiveCategoryBudgets } from '../utils/budget'
import {
  computeEmergencyFundMetrics,
  summarizeSpendingForEmergencyFund,
} from '../utils/emergencyFund'
import { formatINR } from '../utils/format'

export function EmergencyFundPage() {
  const { transactions, budgets } = useTransactions()
  const toast = useToast()

  const [fund, setFund] = useState(() => emergencyFundService.getEmergencyFund())
  const [budgetSettings, setBudgetSettings] = useState(DEFAULT_BUDGET_SETTINGS)
  const [editingSetup, setEditingSetup] = useState(false)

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

  const spendingSummary = useMemo(
    () => summarizeSpendingForEmergencyFund(transactions),
    [transactions],
  )

  const overallBudget = useMemo(() => {
    const categorySum = sumActiveCategoryBudgets(budgets)
    return budgetSettings.monthlyLimit ?? categorySum
  }, [budgetSettings.monthlyLimit, budgets])

  const metrics = useMemo(() => computeEmergencyFundMetrics(fund), [fund])

  function handleSaveSetup(values) {
    const updated = emergencyFundService.saveEmergencyFundSetup(values)
    setFund(updated)
    setEditingSetup(false)
    toast.success(
      `Emergency fund target set to ${formatINR(updated.monthlyEssentialExpenses * updated.targetMonths)}.`,
    )
  }

  function handleSaveContribution(amount) {
    const updated = emergencyFundService.saveMonthlyContribution(amount)
    setFund(updated)
    toast.success(`Monthly contribution plan set to ${formatINR(amount)}.`)
  }

  function handleApplyTargetMonths(months) {
    const updated = emergencyFundService.saveEmergencyFundSetup({
      monthlyEssentialExpenses: fund.monthlyEssentialExpenses,
      currentSavings: fund.currentSavings,
      targetMonths: months,
      monthlyContribution: fund.monthlyContribution,
    })
    setFund(updated)
    toast.success(`Target coverage updated to ${months} months.`)
  }

  function handleContribute(payload) {
    const updated = emergencyFundService.addEmergencyContribution(payload)
    setFund(updated)
    toast.success(`Added ${formatINR(payload.amount)} to your emergency fund.`)
  }

  function handleWithdraw(payload) {
    const updated = emergencyFundService.withdrawFromEmergencyFund(payload)
    setFund(updated)
    toast.info(`Recorded ${formatINR(payload.amount)} withdrawal from emergency fund.`)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">Emergency fund</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Build your safety net
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Plan 3, 6, or 9 months of essential expenses separately from your daily spending. Everything is saved locally on this device.
          </p>
        </div>

        {fund.configured && !editingSetup && (
          <button
            type="button"
            onClick={() => setEditingSetup(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Pencil className="h-4 w-4" />
            Edit target &amp; setup
          </button>
        )}
      </header>

      {!fund.configured || editingSetup ? (
        <EmergencyFundSetupForm
          initialValues={fund}
          essentialSuggestion={spendingSummary.essentialSpent}
          isEditing={fund.configured}
          onSave={handleSaveSetup}
          onCancel={fund.configured ? () => setEditingSetup(false) : undefined}
        />
      ) : (
        <>
          <EmergencyProgressDashboard metrics={metrics} />

          <div className="grid gap-4 xl:grid-cols-2">
            <ContributionPlannerCard
              fund={fund}
              onSaveContribution={handleSaveContribution}
            />
            <FundActivityCard
              currentSavings={fund.currentSavings}
              transactions={fund.transactions}
              onContribute={handleContribute}
              onWithdraw={handleWithdraw}
            />
          </div>

          <EmergencyAiAdvisor
            metrics={metrics}
            budgetSettings={budgetSettings}
            overallBudget={overallBudget}
            spendingSummary={spendingSummary}
            onApplyContribution={handleSaveContribution}
            onApplyTargetMonths={handleApplyTargetMonths}
          />
        </>
      )}
    </div>
  )
}
