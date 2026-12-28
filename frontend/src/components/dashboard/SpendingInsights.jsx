import { CalendarDays, CreditCard, PiggyBank, ShoppingBag, TrendingUp, Wallet } from 'lucide-react'
import { formatDisplayDate } from '../../utils/dates'
import { formatINR, formatPercent } from '../../utils/format'

export function SpendingInsights({ insights }) {
  const cards = [
    {
      icon: TrendingUp,
      label: 'Highest single expense',
      value: insights.highestExpense ? formatINR(insights.highestExpense.amount) : '—',
      detail: insights.highestExpense
        ? `${insights.highestExpense.description} · ${formatDisplayDate(insights.highestExpense.date)}`
        : 'No transactions yet',
    },
    {
      icon: ShoppingBag,
      label: 'Most expensive category',
      value: insights.topCategory?.category ?? '—',
      detail: insights.topCategory ? formatINR(insights.topCategory.amount) : 'No transactions yet',
    },
    {
      icon: Wallet,
      label: 'Average transaction',
      value: formatINR(insights.averageTransaction),
      detail: 'Mean value of logged spends',
    },
    {
      icon: CalendarDays,
      label: 'Highest spending day',
      value: insights.highestSpendingDay ? formatINR(insights.highestSpendingDay.amount) : '—',
      detail: insights.highestSpendingDay
        ? formatDisplayDate(insights.highestSpendingDay.date)
        : 'No transactions yet',
    },
    {
      icon: PiggyBank,
      label: 'No-spend days',
      value: String(insights.noSpendDays),
      detail: 'Days in this period with ₹0 spent',
    },
    {
      icon: CreditCard,
      label: 'Small purchases',
      value: String(insights.smallPurchases.count),
      detail: `${formatINR(insights.smallPurchases.total)} on spends under ₹100`,
    },
  ]

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">Spending insights</h2>
        <p className="text-sm text-slate-500">Calculated from your actual transactions</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <Icon className="h-4 w-4" />
                <p className="text-xs font-medium uppercase tracking-wide">{card.label}</p>
              </div>
              <p className="mt-2 text-lg font-semibold text-slate-900">{card.value}</p>
              <p className="mt-1 text-xs text-slate-500">{card.detail}</p>
            </article>
          )
        })}
      </div>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900">Payment method breakdown</h3>
        {insights.paymentMethods.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">No payments in this period.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {insights.paymentMethods.map((item) => (
              <li key={item.method}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{item.method}</span>
                  <span className="text-slate-500">
                    {formatINR(item.amount)} · {formatPercent(item.percent, 0)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-700"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  )
}
