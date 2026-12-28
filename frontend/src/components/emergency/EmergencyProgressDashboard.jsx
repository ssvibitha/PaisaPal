import { CheckCircle2, IndianRupee, Shield, ShieldCheck, Target } from 'lucide-react'
import { formatINR, formatPercent } from '../../utils/format'

export function EmergencyProgressDashboard({ metrics }) {
  const {
    targetAmount,
    currentSavings,
    remainingAmount,
    percentComplete,
    monthsCovered,
    targetMonths,
    monthlyEssentialExpenses,
    isComplete,
  } = metrics

  const clampedPercent = Math.min(Math.max(percentComplete, 0), 100)
  const monthMarkers = Array.from({ length: targetMonths - 1 }, (_, index) => index + 1)

  const cards = [
    {
      label: 'Emergency target',
      value: formatINR(targetAmount),
      hint: `${formatINR(monthlyEssentialExpenses)} × ${targetMonths} mo`,
      icon: Target,
      tone: 'text-slate-900',
    },
    {
      label: 'Current savings',
      value: formatINR(currentSavings),
      hint: `${monthsCovered.toFixed(1)} months covered`,
      icon: ShieldCheck,
      tone: 'text-teal-700',
    },
    {
      label: isComplete ? 'Above target' : 'Remaining amount',
      value: formatINR(isComplete ? currentSavings - targetAmount : remainingAmount),
      hint: isComplete ? 'Goal fully funded' : 'Left to reach target',
      icon: IndianRupee,
      tone: isComplete ? 'text-emerald-700' : 'text-slate-900',
    },
    {
      label: 'Completed',
      value: formatPercent(Math.min(percentComplete, 999), 0),
      hint: `${targetMonths}-month coverage goal`,
      icon: Shield,
      tone: isComplete ? 'text-emerald-700' : 'text-slate-900',
    },
  ]

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <article key={card.label} className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <span className="rounded-lg bg-white p-1.5 text-teal-700 shadow-xs">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.hint}</p>
            </article>
          )
        })}
      </div>

      <div className="mt-5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            {isComplete && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
            {isComplete
              ? 'Target achieved — your safety net is fully funded!'
              : `${monthsCovered.toFixed(1)} of ${targetMonths} months funded (${formatPercent(percentComplete, 1)})`}
          </span>
          <span className="text-slate-400">
            {formatINR(currentSavings)} / {formatINR(targetAmount)}
          </span>
        </div>

        <div className="relative h-3.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isComplete ? 'bg-emerald-600' : 'bg-teal-600'
            }`}
            style={{ width: `${clampedPercent}%` }}
          />
          {monthMarkers.map((month) => (
            <span
              key={month}
              className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/85"
              style={{ left: `${(month / targetMonths) * 100}%` }}
              aria-hidden="true"
            />
          ))}
        </div>

        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>0 mo</span>
          <span>{Math.round(targetMonths / 2)} mo</span>
          <span>{targetMonths} mo target</span>
        </div>
      </div>
    </section>
  )
}
