import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { EMERGENCY_COVERAGE_OPTIONS } from '../../constants/finance'
import { formatINR } from '../../utils/format'

export function EmergencyFundSetupForm({
  initialValues,
  essentialSuggestion,
  isEditing = false,
  onSave,
  onCancel,
}) {
  const [expenses, setExpenses] = useState(
    initialValues?.monthlyEssentialExpenses > 0
      ? String(initialValues.monthlyEssentialExpenses)
      : '',
  )
  const [savings, setSavings] = useState(
    initialValues?.configured ? String(initialValues.currentSavings ?? 0) : '',
  )
  const [targetMonths, setTargetMonths] = useState(
    EMERGENCY_COVERAGE_OPTIONS.includes(initialValues?.targetMonths)
      ? initialValues.targetMonths
      : 6,
  )
  const [error, setError] = useState('')

  const numericExpenses = Math.max(0, Number(expenses) || 0)
  const numericSavings = Math.max(0, Number(savings) || 0)
  const computedTarget = numericExpenses * targetMonths
  const remainingPreview = Math.max(0, computedTarget - numericSavings)

  function handleSubmit(event) {
    event.preventDefault()
    const expVal = Number(expenses)
    const savVal = savings.trim() === '' ? 0 : Number(savings)

    if (expenses.trim() === '' || Number.isNaN(expVal) || expVal <= 0) {
      setError('Enter your monthly essential expenses (greater than ₹0).')
      return
    }
    if (Number.isNaN(savVal) || savVal < 0) {
      setError('Current savings must be ₹0 or more.')
      return
    }

    setError('')
    onSave({
      monthlyEssentialExpenses: Math.round(expVal),
      currentSavings: Math.round(savVal),
      targetMonths,
    })
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEditing ? 'Update emergency fund target' : 'Set up your emergency fund'}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Enter your core monthly costs (rent, groceries, bills, EMIs, healthcare) and choose how many months of safety net you want.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ef-essentials" className="text-sm font-medium text-slate-700">
                Monthly essential expenses (₹)
              </label>
              {essentialSuggestion > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExpenses(String(Math.round(essentialSuggestion)))
                    setError('')
                  }}
                  className="text-xs font-medium text-teal-700 hover:underline"
                >
                  Use {formatINR(Math.round(essentialSuggestion))}
                </button>
              )}
            </div>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                ₹
              </span>
              <input
                id="ef-essentials"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={expenses}
                onChange={(event) => {
                  setExpenses(event.target.value)
                  setError('')
                }}
                placeholder="25000"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-7 text-sm text-slate-900 outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
              />
            </div>
            {essentialSuggestion > 0 && (
              <p className="mt-1 text-xs text-slate-400">
                Based on your Food, Bills, Healthcare, Travel &amp; Education spend this month.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="ef-savings" className="text-sm font-medium text-slate-700">
              Current emergency savings (₹)
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                ₹
              </span>
              <input
                id="ef-savings"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={savings}
                onChange={(event) => {
                  setSavings(event.target.value)
                  setError('')
                }}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-7 text-sm text-slate-900 outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
              />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Tracked separately from your ordinary expenses.
            </p>
          </div>
        </div>

        <div>
          <span className="text-sm font-medium text-slate-700">Target coverage</span>
          <div className="mt-2 grid grid-cols-3 gap-3">
            {EMERGENCY_COVERAGE_OPTIONS.map((months) => {
              const selected = targetMonths === months
              return (
                <button
                  key={months}
                  type="button"
                  onClick={() => setTargetMonths(months)}
                  className={`rounded-xl border px-3 py-3 text-center transition-colors ${
                    selected
                      ? 'border-teal-700 bg-teal-50 text-teal-800 ring-1 ring-teal-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-base font-semibold">{months} months</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {months === 3
                      ? 'Starter buffer'
                      : months === 6
                        ? 'Recommended'
                        : 'Extra security'}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-100 bg-teal-50/70 px-4 py-3.5">
          <div>
            <p className="text-xs font-medium text-teal-800">Calculated emergency fund target</p>
            <p className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900">
              {formatINR(computedTarget)}
            </p>
          </div>
          {computedTarget > 0 && (
            <p className="text-xs text-slate-600">
              {formatINR(numericExpenses)} × {targetMonths} months
              {remainingPreview > 0
                ? ` · ${formatINR(remainingPreview)} to build`
                : ' · Fully funded!'}
            </p>
          )}
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
          >
            {isEditing ? 'Save changes' : 'Create emergency fund'}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
