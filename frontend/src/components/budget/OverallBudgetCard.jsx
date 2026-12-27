import { useState } from 'react'
import { AlertTriangle, Check, Pencil, Wallet, X } from 'lucide-react'
import { getBudgetThreshold, getThresholdMeta } from '../../utils/budget'
import { formatINR, formatPercent } from '../../utils/format'

export function OverallBudgetCard({
  overallBudget,
  categorySum,
  totalSpent,
  monthLabelText,
  onSaveLimit,
  onMatchCategories,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const remaining = overallBudget - totalSpent
  const percent = overallBudget > 0 ? (totalSpent / overallBudget) * 100 : 0
  const threshold = overallBudget > 0 ? getBudgetThreshold(percent) : 'ok'
  const meta = getThresholdMeta(threshold)
  const diffFromCategories = overallBudget - categorySum

  function startEdit() {
    setDraft(overallBudget > 0 ? String(overallBudget) : '')
    setError('')
    setEditing(true)
  }

  async function handleSave(event) {
    event.preventDefault()
    const amount = Number(draft)
    if (draft.trim() === '' || Number.isNaN(amount) || amount < 0) {
      setError('Enter a valid amount (₹0 or more).')
      return
    }
    setSaving(true)
    try {
      await onSaveLimit(Math.round(amount))
      setEditing(false)
      setError('')
    } catch (err) {
      setError(err.message || 'Could not save overall budget.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">Overall monthly budget</h2>
              {meta.badge && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badgeClass}`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  {meta.label} ({meta.badge})
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-slate-500">Spending limit for {monthLabelText}</p>
          </div>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={startEdit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            {overallBudget > 0 ? 'Edit limit' : 'Set limit'}
          </button>
        ) : (
          <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value)
                  setError('')
                }}
                aria-label="Overall monthly budget limit"
                placeholder="30000"
                autoFocus
                className="w-36 rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-7 text-sm text-slate-900 outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false)
                setError('')
              }}
              aria-label="Cancel editing overall budget"
              className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>

      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-medium text-slate-500">Total budget</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {formatINR(overallBudget)}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-medium text-slate-500">Amount spent</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {formatINR(totalSpent)}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-medium text-slate-500">
            {remaining < 0 ? 'Over budget by' : 'Remaining balance'}
          </p>
          <p
            className={`mt-1 text-2xl font-semibold tracking-tight ${
              remaining < 0 ? 'text-rose-600' : 'text-teal-700'
            }`}
          >
            {formatINR(Math.abs(remaining))}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className={`font-medium ${meta.textClass}`}>
            {overallBudget > 0
              ? `${formatPercent(percent, 1)} used`
              : 'No overall limit set yet'}
          </span>
          <span className="text-slate-400">Warnings at 75% · 90% · 100%</span>
        </div>
        <div className="relative h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
            style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
          />
          <span
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/80"
            style={{ left: '75%' }}
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/80"
            style={{ left: '90%' }}
            aria-hidden="true"
          />
        </div>
      </div>

      {categorySum > 0 && Math.abs(diffFromCategories) >= 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
          <span>
            Category budgets sum to <strong>{formatINR(categorySum)}</strong> (
            {diffFromCategories > 0
              ? `${formatINR(diffFromCategories)} unallocated`
              : `${formatINR(Math.abs(diffFromCategories))} above overall limit`}
            ).
          </span>
          <button
            type="button"
            onClick={onMatchCategories}
            className="font-medium text-teal-700 hover:text-teal-800 hover:underline"
          >
            Match overall limit to categories
          </button>
        </div>
      )}
    </section>
  )
}
