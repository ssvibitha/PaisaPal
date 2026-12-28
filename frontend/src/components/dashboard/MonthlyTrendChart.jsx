import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatINR } from '../../utils/format'
import { monthLabel } from '../../utils/dates'

export function MonthlyTrendChart({ data, year, month, onMonthChange }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Monthly spending trend</h2>
          <p className="text-sm text-slate-500">{monthLabel(year, month)}</p>
        </div>
        <input
          type="month"
          value={`${year}-${String(month).padStart(2, '0')}`}
          onChange={(event) => {
            const [nextYear, nextMonth] = event.target.value.split('-').map(Number)
            onMonthChange(nextYear, nextMonth)
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          aria-label="Select month"
        />
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f766e" stopOpacity={0.2} />
                <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const point = payload[0].payload
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
                    <p className="text-slate-500">{point.date}</p>
                    <p className="font-medium text-slate-900">{formatINR(point.amount)}</p>
                  </div>
                )
              }}
            />
            <Area type="monotone" dataKey="amount" stroke="#0f766e" strokeWidth={2} fill="url(#spendFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
