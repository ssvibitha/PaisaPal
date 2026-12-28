import { useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { getSavingsGoalSuggestions } from '../../services/aiService'

export function SavingsGoalsAiAdvisor({
  goalsWithMetrics,
  budgetSettings,
  overallBudget,
  recentMonthSpent,
  topCategories,
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [advice, setAdvice] = useState(null)

  async function handleAnalyze() {
    if (goalsWithMetrics.length === 0) return
    setLoading(true)
    setError('')

    const result = await getSavingsGoalSuggestions({
      goals: goalsWithMetrics.map(({ goal, metrics }) => ({
        name: goal.name,
        targetAmount: metrics.targetAmount,
        currentSavings: metrics.currentSavings,
        remainingAmount: metrics.remainingAmount,
        targetDate: goal.targetDate,
        monthlyRequired: metrics.monthlyRequired,
        currentMonthlyRate: metrics.currentMonthlyRate,
        isOverdue: metrics.isOverdue,
        isComplete: metrics.isComplete,
      })),
      monthlyIncome: budgetSettings?.monthlyIncome || 0,
      overallBudget,
      recentMonthSpent,
      topCategories,
    })

    setLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    setAdvice(result)
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">AI saving suggestions</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Powered by Sarvam 105B using your goals, budget, and spending patterns.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading || goalsWithMetrics.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analysing…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {advice ? 'Refresh suggestions' : 'Get AI suggestions'}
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
          {goalsWithMetrics.length === 0
            ? 'Create a savings goal first to unlock personalized Sarvam 105B advice.'
            : 'Click Get AI suggestions for realistic ways to fund your goals on time.'}
        </div>
      )}

      {advice && (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-4">
            <p className="text-sm leading-6 text-slate-800">{advice.summary}</p>
            <p className="mt-2 text-xs text-slate-500">Model: {advice.model}</p>
          </div>

          {advice.suggestions.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {advice.suggestions.map((item) => (
                <article key={item.title} className="rounded-xl border border-slate-200 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600">{item.detail}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
