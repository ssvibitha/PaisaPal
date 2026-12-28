import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatINR } from '../../utils/format'

export function YearlyOverviewChart({ data, year, onYearChange, years }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Yearly spending overview</h2>
          <p className="text-sm text-slate-500">Totals by month</p>
        </div>
        <select
          value={year}
          onChange={(event) => onYearChange(Number(event.target.value))}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          aria-label="Select year"
        >
          {years.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
            />
            <Tooltip
              cursor={{ fill: '#f1f5f9' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const item = payload[0].payload
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
                    <p>
                      {item.label} {year}
                    </p>
                    <p className="font-medium">{formatINR(item.amount)}</p>
                  </div>
                )
              }}
            />
            <Bar dataKey="amount" fill="#0f766e" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
