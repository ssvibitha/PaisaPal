import { CalendarClock, TrendingUp } from 'lucide-react'
import { formatINR } from '../../utils/format'

export function SpendingForecastCard({ forecast, overallBudget, totalSpent }) {
  const { status, averageDaily, projectedTotal, projectedDelta, safeDailyBudget, isProjectedOver, totalDays, daysElapsed, daysRemaining } = forecast

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
          <TrendingUp className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">Spending forecast</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {status === 'past'
              ? 'Month completed — final spending summary'
              : status === 'future'
                ? 'This month has not started yet'
                : 'Projected month-end total from daily average'}
          </p>
        </div>
      </div>

      {status === 'future' ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
          <CalendarClock className="h-6 w-6 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">No spending pace yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Budget allows roughly{' '}
            <strong>{formatINR(safeDailyBudget, { fractionDigits: 0 })}/day</strong> across{' '}
            {totalDays} days.
          </p>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">
              {status === 'past' ? 'Final month total' : 'Estimated month-end spend'}
            </p>
            <p
              className={`mt-1 text-2xl font-semibold tracking-tight ${
                isProjectedOver ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {formatINR(projectedTotal, { fractionDigits: 0 })}
            </p>
            {overallBudget > 0 && (
              <p
                className={`mt-1.5 text-xs font-medium ${
                  isProjectedOver ? 'text-rose-600' : 'text-teal-700'
                }`}
              >
                {totalSpent === 0
                  ? 'Add expenses this month to generate a forecast.'
                  : isProjectedOver
                    ? `Projected to exceed limit by ${formatINR(Math.abs(projectedDelta), { fractionDigits: 0 })}`
                    : `Projected to stay ${formatINR(projectedDelta, { fractionDigits: 0 })} under limit`}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Avg daily spend</p>
              <p className="mt-1 font-semibold text-slate-900">
                {formatINR(averageDaily, { fractionDigits: 0 })}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-xs text-slate-500">
                {status === 'current' ? 'Safe daily pace' : 'Days in month'}
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {status === 'current'
                  ? daysRemaining > 0
                    ? `${formatINR(safeDailyBudget, { fractionDigits: 0 })}/day`
                    : 'Last day'
                  : `${totalDays} days`}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Day {daysElapsed} of {totalDays}
            {status === 'current' ? ` · ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left` : ''}
          </p>
        </div>
      )}
    </section>
  )
}
