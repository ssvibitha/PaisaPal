import { useState } from 'react'
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react'
import { getEmergencyFundRecommendations } from '../../services/aiService'
import { formatINR } from '../../utils/format'

export function EmergencyAiAdvisor({
  metrics,
  budgetSettings,
  overallBudget,
  spendingSummary,
  onApplyContribution,
  onApplyTargetMonths,
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [advice, setAdvice] = useState(null)
  const [appliedContribution, setAppliedContribution] = useState(false)
  const [appliedMonths, setAppliedMonths] = useState(false)

  async function handleAnalyze() {
    setLoading(true)
    setError('')
    setAppliedContribution(false)
    setAppliedMonths(false)

    const result = await getEmergencyFundRecommendations({
      monthlyEssentialExpenses: metrics.monthlyEssentialExpenses,
      currentSavings: metrics.currentSavings,
      targetMonths: metrics.targetMonths,
      targetAmount: metrics.targetAmount,
      remainingAmount: metrics.remainingAmount,
      monthlyContribution: metrics.monthlyContribution,
      overallBudget,
      monthlyIncome: budgetSettings?.monthlyIncome || 0,
      savingsGoal: budgetSettings?.savingsGoal || 0,
      recentMonthSpent: spendingSummary.totalSpent,
      essentialSpendThisMonth: spendingSummary.essentialSpent,
      discretionarySpendThisMonth: spendingSummary.discretionarySpent,
      topCategories: spendingSummary.topCategories,
    })

    setLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    setAdvice(result)
  }

  function handleApplyContrib() {
    if (advice?.recommendedMonthlyContribution == null) return
    onApplyContribution(advice.recommendedMonthlyContribution)
    setAppliedContribution(true)
  }

  function handleApplyMonths() {
    if (!advice?.recommendedTargetMonths) return
    onApplyTargetMonths(advice.recommendedTargetMonths)
    setAppliedMonths(true)
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              AI emergency fund recommendations
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Powered by Sarvam 105B using your budget settings and real spending patterns.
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
          Click <strong className="text-slate-700">Get AI recommendations</strong> to get a
          realistic monthly deposit plan tailored to your spending.
        </div>
      )}

      {advice && (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-4">
            <p className="text-sm leading-6 text-slate-800">{advice.summary}</p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-teal-100 pt-3">
              <p className="text-xs text-slate-500">Model: {advice.model}</p>
              <div className="flex flex-wrap items-center gap-2">
                {advice.recommendedTargetMonths &&
                  advice.recommendedTargetMonths !== metrics.targetMonths && (
                    <button
                      type="button"
                      onClick={handleApplyMonths}
                      disabled={appliedMonths}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-50 disabled:opacity-60"
                    >
                      {appliedMonths ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Coverage applied
                        </>
                      ) : (
                        `Set target to ${advice.recommendedTargetMonths} months`
                      )}
                    </button>
                  )}

                {advice.recommendedMonthlyContribution !== null && (
                  <button
                    type="button"
                    onClick={handleApplyContrib}
                    disabled={appliedContribution}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {appliedContribution ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Plan applied
                      </>
                    ) : (
                      `Save ${formatINR(advice.recommendedMonthlyContribution)}/mo`
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {advice.tips.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {advice.tips.map((tip) => (
                <article
                  key={tip.title}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <h3 className="text-sm font-semibold text-slate-900">{tip.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600">{tip.detail}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
