import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { AiInsightsCard } from '../components/dashboard/AiInsightsCard'
import { BudgetUtilisation } from '../components/dashboard/BudgetUtilisation'
import { CategoryChart } from '../components/dashboard/CategoryChart'
import { DashboardHeader } from '../components/dashboard/DashboardHeader'
import { MonthlyTrendChart } from '../components/dashboard/MonthlyTrendChart'
import { OverviewCards } from '../components/dashboard/OverviewCards'
import { SpendingInsights } from '../components/dashboard/SpendingInsights'
import { WeeklyComparisonChart } from '../components/dashboard/WeeklyComparisonChart'
import { YearlyOverviewChart } from '../components/dashboard/YearlyOverviewChart'
import { useTransactions } from '../context/TransactionContext'
import { getMonthBounds } from '../utils/dates'
import {
  budgetUtilisation,
  categorySpending,
  dailySpending,
  filterTransactions,
  getOverview,
  spendingInsights,
  sumAmounts,
  weeklySpending,
  yearlySpending,
} from '../utils/metrics'

const now = new Date()

export function DashboardPage() {
  const { transactions, budgets, loading } = useTransactions()
  const navigate = useNavigate()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const monthBounds = getMonthBounds(year, month)
  const [rangeStart, setRangeStart] = useState(monthBounds.start)
  const [rangeEnd, setRangeEnd] = useState(monthBounds.end)

  const years = useMemo(() => {
    const fromData = transactions.map((item) => Number(item.date.slice(0, 4)))
    return [...new Set([now.getFullYear(), ...fromData])].sort((a, b) => b - a)
  }, [transactions])

  function handleMonthChange(nextYear, nextMonth) {
    setYear(nextYear)
    setMonth(nextMonth)
    const bounds = getMonthBounds(nextYear, nextMonth)
    setRangeStart(bounds.start)
    setRangeEnd(bounds.end)
  }

  function handleYearChange(nextYear) {
    handleMonthChange(nextYear, month)
  }

  const rangeTransactions = useMemo(
    () => filterTransactions(transactions, { start: rangeStart, end: rangeEnd }),
    [transactions, rangeStart, rangeEnd],
  )

  const overview = useMemo(
    () => getOverview(transactions, { year, month, start: rangeStart, end: rangeEnd }),
    [transactions, year, month, rangeStart, rangeEnd],
  )

  const budgetsForRange = useMemo(
    () => budgetUtilisation(transactions, budgets, rangeStart, rangeEnd),
    [transactions, budgets, rangeStart, rangeEnd],
  )

  const remainingBudget = useMemo(() => {
    const allocated = budgetsForRange.reduce((total, item) => total + item.allocated, 0)
    return allocated - sumAmounts(rangeTransactions)
  }, [budgetsForRange, rangeTransactions])

  const trend = useMemo(() => dailySpending(transactions, year, month), [transactions, year, month])
  const categories = useMemo(
    () => categorySpending(transactions, rangeStart, rangeEnd),
    [transactions, rangeStart, rangeEnd],
  )
  const weekly = useMemo(() => weeklySpending(transactions, year, month), [transactions, year, month])
  const yearly = useMemo(() => yearlySpending(transactions, year), [transactions, year])
  const insights = useMemo(
    () => spendingInsights(transactions, rangeStart, rangeEnd),
    [transactions, rangeStart, rangeEnd],
  )

  if (loading) {
    return <p className="text-sm text-slate-500">Loading your dashboard…</p>
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <DashboardHeader />

      <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label htmlFor="range-start" className="text-xs font-medium text-slate-500">
            From
          </label>
          <input
            id="range-start"
            type="date"
            value={rangeStart}
            onChange={(event) => setRangeStart(event.target.value)}
            className="mt-1 block rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="range-end" className="text-xs font-medium text-slate-500">
            To
          </label>
          <input
            id="range-end"
            type="date"
            value={rangeEnd}
            onChange={(event) => setRangeEnd(event.target.value)}
            className="mt-1 block rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <p className="pb-2 text-xs text-slate-400">
          Cards, insights, budget and category charts follow this date range. Trend and weekly charts follow the selected month.
        </p>
      </section>

      <OverviewCards overview={overview} remainingBudget={remainingBudget} />

      <div className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <MonthlyTrendChart data={trend} year={year} month={month} onMonthChange={handleMonthChange} />
        </div>
        <div className="xl:col-span-2">
          <CategoryChart
            data={categories}
            activeCategory={null}
            onSelectCategory={(category) => {
              if (category) {
                navigate(`/transactions?category=${encodeURIComponent(category)}`)
              }
            }}
          />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <WeeklyComparisonChart weeks={weekly.weeks} highestWeek={weekly.highestWeek} />
        <YearlyOverviewChart data={yearly} year={year} years={years} onYearChange={handleYearChange} />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-2">
          <BudgetUtilisation items={budgetsForRange} />
        </div>
        <div className="xl:col-span-3">
          <SpendingInsights insights={insights} />
        </div>
      </div>

      <AiInsightsCard />

      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-slate-900">Transactions</p>
          <p className="text-xs text-slate-500">
            Search, filter, edit, or delete all expenses on the dedicated transactions page.
          </p>
        </div>
        <Link
          to="/transactions"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-sm font-medium text-teal-800 hover:bg-teal-100"
        >
          View all transactions
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}
