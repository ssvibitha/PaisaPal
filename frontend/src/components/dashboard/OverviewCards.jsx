import { ArrowDownRight, ArrowUpRight, IndianRupee, PiggyBank, Receipt, TrendingDown } from 'lucide-react'
import { formatINR, formatNumber } from '../../utils/format'

function ChangeBadge({ current, previous, invert = false }) {
  if (previous === 0 && current === 0) {
    return <p className="mt-3 text-xs text-slate-400">No change vs last month</p>
  }
  if (previous === 0) {
    return <p className="mt-3 text-xs text-slate-400">No data last month</p>
  }
  const diff = current - previous
  const percent = (diff / previous) * 100
  const up = diff > 0
  const positive = invert ? !up : up
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <p className={`mt-3 inline-flex items-center gap-1 text-xs font-medium ${positive ? 'text-emerald-600' : 'text-rose-600'}`}>
      <Icon className="h-3.5 w-3.5" />
      {Math.abs(percent).toFixed(1)}% vs last month
    </p>
  )
}

const cards = [
  {
    key: 'total',
    label: 'Total expenses',
    hint: 'This period',
    icon: IndianRupee,
  },
  {
    key: 'remaining',
    label: 'Remaining budget',
    hint: 'Across categories',
    icon: PiggyBank,
  },
  {
    key: 'count',
    label: 'Transactions',
    hint: 'Logged this period',
    icon: Receipt,
  },
  {
    key: 'average',
    label: 'Average daily spending',
    hint: 'Based on days so far',
    icon: TrendingDown,
  },
]

export function OverviewCards({ overview, remainingBudget }) {
  const values = {
    total: formatINR(overview.total),
    remaining: formatINR(remainingBudget),
    count: formatNumber(overview.transactionCount),
    average: formatINR(overview.averageDaily, { fractionDigits: 0 }),
  }

  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <article key={card.key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <p className="text-sm text-slate-500">{card.label}</p>
              <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{values[card.key]}</p>
            <p className="mt-1 text-xs text-slate-400">{card.hint}</p>
            {card.key === 'total' && (
              <ChangeBadge current={overview.total} previous={overview.previousTotal} invert />
            )}
            {card.key === 'count' && (
              <ChangeBadge current={overview.transactionCount} previous={overview.previousCount} invert />
            )}
            {card.key === 'average' && (
              <ChangeBadge current={overview.averageDaily} previous={overview.previousAverageDaily} invert />
            )}
            {card.key === 'remaining' && (
              <p className={`mt-3 text-xs font-medium ${remainingBudget < 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                {remainingBudget < 0 ? 'Over budget this month' : 'Left to spend this month'}
              </p>
            )}
          </article>
        )
      })}
    </section>
  )
}
