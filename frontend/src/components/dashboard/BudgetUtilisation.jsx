import { CATEGORY_COLORS } from '../../constants/finance'
import { formatINR, formatPercent } from '../../utils/format'

export function BudgetUtilisation({ items }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">Budget utilisation</h2>
      <p className="mb-5 text-sm text-slate-500">Allocated vs spent this month</p>
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.category}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-800">{item.category}</span>
              <span className="text-slate-500">
                {formatINR(item.spent)} / {formatINR(item.allocated)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(item.percent, 100)}%`,
                  background:
                    item.status === 'over'
                      ? '#dc2626'
                      : item.status === 'warning'
                        ? '#d97706'
                        : CATEGORY_COLORS[item.category],
                }}
              />
            </div>
            <p
              className={`mt-1 text-xs ${
                item.status === 'over'
                  ? 'text-rose-600'
                  : item.status === 'warning'
                    ? 'text-amber-600'
                    : 'text-slate-400'
              }`}
            >
              {item.status === 'over'
                ? `Over by ${formatINR(Math.abs(item.remaining))} (${formatPercent(item.percent, 0)})`
                : `${formatINR(item.remaining)} remaining · ${formatPercent(item.percent, 0)} used`}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
