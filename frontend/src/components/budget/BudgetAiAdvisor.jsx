import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Loader2, Sparkles } from 'lucide-react'
import { getBudgetRecommendations } from '../../services/aiService'
import { formatINR } from '../../utils/format'

export function BudgetAiAdvisor({
  monthLabelText,
  monthProgress,
  overallBudget,
  totalSpent,
  projectedMonthEnd,
  savingsGoal,
  monthlyIncome,
  rows,
  onApplyCategoryBudget,
  onApplyOverallBudget,
  onApplyAll,
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [advice, setAdvice] = useState(null)
  const [appliedKeys, setAppliedKeys] = useState(() => new Set())

  async function handleAnalyze() {
    setLoading(true)
    setError('')
    setAppliedKeys(new Set())

    const result = await getBudgetRecommendations({
      monthLabel: monthLabelText,
      daysElapsed: monthProgress.daysElapsed,
      totalDays: monthProgress.totalDays,
      overallBudget,
      totalSpent,
      projectedMonthEnd,
      savingsGoal,
      monthlyIncome,
      categories: rows.map((row) => ({
        category: row.category,
        allocated: row.allocated,
        spent: row.spent,
        prevSpent: row.prevSpent,
        count: row.count,
      })),
    })

    setLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    setAdvice(result)
  }

  async function handleApplyOne(rec) {
    setError('')
    try {
      await onApplyCategoryBudget(rec.category, rec.suggestedBudget)
      setAppliedKeys((current) => new Set(current).add(rec.category))
    } catch (err) {
      setError(err.message || `Could not apply ${rec.category} budget.`)
    }
  }

  async function handleApplyOverall() {
    if (!advice?.overallSuggestedBudget) return
    setError('')
    try {
      await onApplyOverallBudget(advice.overallSuggestedBudget)
      setAppliedKeys((current) => new Set(current).add('__overall__'))
    } catch (err) {
      setError(err.message || 'Could not apply overall budget.')
    }
  }

  async function handleApplyAllRecommendations() {
    if (!advice) return
    setError('')
    try {
      await onApplyAll(advice.recommendations, advice.overallSuggestedBudget)
      const next = new Set(['__overall__'])
      advice.recommendations.forEach((rec) => next.add(rec.category))
      setAppliedKeys(next)
    } catch (err) {
      setError(err.message || 'Could not apply AI budget recommendations.')
    }
  }

  const actionableRecs = advice?.recommendations?.filter((rec) => rec.action !== 'keep') ?? []
  const allActionableApplied =
    actionableRecs.length > 0 && actionableRecs.every((rec) => appliedKeys.has(rec.category))

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">AI budget recommendations</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Powered by Sarvam 105B — analyses your actual spending pace and suggests realistic ₹ limits.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analysing…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {advice ? 'Refresh advice' : 'Get AI recommendations'}
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={handleAnalyze}
            className="text-xs font-semibold underline hover:text-rose-800"
          >
            Try again
          </button>
        </div>
      )}

      {!advice && !loading && !error && (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          Click <strong className="text-slate-700">Get AI recommendations</strong> to review your{' '}
          {monthLabelText} spending with Sarvam 105B.
        </div>
      )}

      {advice && (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-4">
            <p className="text-sm leading-6 text-slate-800">{advice.summary}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-teal-100 pt-3">
              <p className="text-xs text-slate-500">Model: {advice.model}</p>
              <div className="flex flex-wrap items-center gap-2">
                {advice.overallSuggestedBudget && (
                  <button
                    type="button"
                    onClick={handleApplyOverall}
                    disabled={appliedKeys.has('__overall__')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-50 disabled:opacity-60"
                  >
                    {appliedKeys.has('__overall__') ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Overall applied
                      </>
                    ) : (
                      `Set overall to ${formatINR(advice.overallSuggestedBudget)}`
                    )}
                  </button>
                )}
                {actionableRecs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleApplyAllRecommendations}
                    disabled={allActionableApplied}
                    className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {allActionableApplied ? 'All applied' : 'Apply all'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {advice.recommendations.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {advice.recommendations.map((rec) => {
                const delta = rec.suggestedBudget - rec.currentBudget
                const applied = appliedKeys.has(rec.category)
                const isIncrease = rec.action === 'increase'
                const isDecrease = rec.action === 'decrease'

                return (
                  <article
                    key={rec.category}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{rec.category}</h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatINR(rec.currentBudget)} →{' '}
                            <strong className="text-slate-800">
                              {formatINR(rec.suggestedBudget)}
                            </strong>
                          </p>
                        </div>
                        {isIncrease ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                            <ArrowUpRight className="h-3 w-3" />+{formatINR(delta)}
                          </span>
                        ) : isDecrease ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            <ArrowDownRight className="h-3 w-3" />−{formatINR(Math.abs(delta))}
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            Keep
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-5 text-slate-600">{rec.reason}</p>
                    </div>

                    {rec.action !== 'keep' && (
                      <div className="mt-3 pt-2">
                        <button
                          type="button"
                          onClick={() => handleApplyOne(rec)}
                          disabled={applied}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:border-teal-200 disabled:bg-teal-50 disabled:text-teal-700"
                        >
                          {applied ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Applied
                            </>
                          ) : (
                            `Apply ${formatINR(rec.suggestedBudget)}`
                          )}
                        </button>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
