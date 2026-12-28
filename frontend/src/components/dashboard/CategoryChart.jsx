import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { CATEGORY_COLORS } from '../../constants/finance'
import { formatINR, formatPercent } from '../../utils/format'

export function CategoryChart({ data, activeCategory, onSelectCategory }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Category-wise spending</h2>
          <p className="text-sm text-slate-500">Click a slice to filter transactions</p>
        </div>
        {activeCategory && (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="text-xs font-medium text-teal-700 hover:underline"
          >
            Clear filter
          </button>
        )}
      </div>
      {data.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-400">No spending in this period.</p>
      ) : (
        <div className="grid items-center gap-4 md:grid-cols-[1fr_1fr]">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="amount"
                  nameKey="category"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={2}
                  onClick={(entry) => onSelectCategory(entry.category)}
                  cursor="pointer"
                >
                  {data.map((item) => (
                    <Cell
                      key={item.category}
                      fill={CATEGORY_COLORS[item.category]}
                      stroke={activeCategory === item.category ? '#0f172a' : '#fff'}
                      strokeWidth={activeCategory === item.category ? 2 : 1}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const item = payload[0].payload
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
                        <p className="font-medium">{item.category}</p>
                        <p>
                          {formatINR(item.amount)} · {formatPercent(item.percent)}
                        </p>
                      </div>
                    )
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2">
            {data.map((item) => (
              <li key={item.category}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(item.category === activeCategory ? null : item.category)}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm ${
                    activeCategory === item.category ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: CATEGORY_COLORS[item.category] }}
                    />
                    {item.category}
                  </span>
                  <span className="text-slate-500">
                    {formatINR(item.amount)} · {formatPercent(item.percent, 0)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
