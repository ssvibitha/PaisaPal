import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CalendarCheck, Check } from 'lucide-react'
import { computeEmergencyFundMetrics } from '../../utils/emergencyFund'
import { formatINR } from '../../utils/format'

const QUICK_CONTRIBUTIONS = [2000, 5000, 10000, 15000]

export function ContributionPlannerCard({ fund, onSaveContribution }) {
  const [draft, setDraft] = useState(String(fund.monthlyContribution || 0))
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    setDraft(String(fund.monthlyContribution || 0))
  }, [fund.monthlyContribution])

  const previewAmount = Math.max(0, Math.round(Number(draft) || 0))
  const previewMetrics = computeEmergencyFundMetrics({
    ...fund,
    monthlyContribution: previewAmount,
  })
  const isDirty = previewAmount !== (fund.monthlyContribution || 0)

  const sliderMax = Math.max(25000, Math.ceil((previewMetrics.targetAmount || 50000) / 6 / 1000) * 1000)

  function handleSave(event) {
    event.preventDefault()
    onSaveContribution(previewAmount)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
          <CalendarCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">Monthly contribution planner</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Adjust your monthly deposit to estimate when you will reach {formatINR(previewMetrics.targetAmount)}.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[160px] flex-1">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
              ₹
            </span>
            <input
              type="number"
              min="0"
              step="500"
              inputMode="numeric"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value)
                setSavedNotice(false)
              }}
              aria-label="Planned monthly contribution"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-7 text-sm font-medium text-slate-900 outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>
          <button
            type="submit"
            disabled={!isDirty && !savedNotice}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" />
                Saved
              </>
            ) : (
              'Save plan'
            )}
          </button>
        </div>

        <input
          type="range"
          min="0"
          max={sliderMax}
          step="500"
          value={Math.min(previewAmount, sliderMax)}
          onChange={(event) => {
            setDraft(event.target.value)
            setSavedNotice(false)
          }}
          aria-label="Monthly contribution slider"
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-teal-700"
        />

        <div className="flex flex-wrap gap-2">
          {QUICK_CONTRIBUTIONS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => {
                setDraft(String(amount))
                setSavedNotice(false)
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                previewAmount === amount
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {formatINR(amount)}/mo
            </button>
          ))}
        </div>
      </form>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-sm">
        <div>
          <p className="text-xs text-slate-500">Estimated completion</p>
          <p className="mt-0.5 font-semibold text-slate-900">
            {previewMetrics.estimatedDateLabel}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Time remaining</p>
          <p className="mt-0.5 font-semibold text-slate-900">
            {previewMetrics.isComplete
              ? 'Complete'
              : previewMetrics.estimatedMonths === null
                ? '—'
                : `${previewMetrics.estimatedMonths} month${previewMetrics.estimatedMonths === 1 ? '' : 's'}`}
          </p>
        </div>
      </div>

      {previewMetrics.projectionSeries.length > 0 && (
        <div className="mt-4 h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={previewMetrics.projectionSeries}
              margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="emergencyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f766e" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                minTickGap={16}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={56}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(value) =>
                  value >= 100000
                    ? `${(value / 100000).toFixed(1)}L`
                    : value >= 1000
                      ? `${Math.round(value / 1000)}k`
                      : value
                }
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const point = payload[0].payload
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                      <p className="font-medium text-slate-500">{point.label}</p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900">
                        {formatINR(point.rawBalance)}
                      </p>
                      <p className="text-slate-400">Target: {formatINR(point.target)}</p>
                    </div>
                  )
                }}
              />
              <ReferenceLine
                y={previewMetrics.targetAmount}
                stroke="#0284c7"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#0f766e"
                strokeWidth={2}
                fill="url(#emergencyFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {previewMetrics.projectionTruncated && (
        <p className="mt-1 text-xs text-slate-400">
          Chart shows the first 36 months; full completion takes {previewMetrics.estimatedMonths} months.
        </p>
      )}
    </section>
  )
}
