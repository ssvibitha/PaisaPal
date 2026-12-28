import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { formatINR } from '../../utils/format'
import { computeGoalMetrics, getDefaultGoalDate } from '../../utils/savingsGoals'

export function GoalFormModal({ open, initialGoal, onSave, onClose }) {
  const isEdit = Boolean(initialGoal)

  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [currentSavings, setCurrentSavings] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setName(initialGoal?.name ?? '')
    setTargetAmount(initialGoal ? String(initialGoal.targetAmount) : '')
    setCurrentSavings(initialGoal ? String(initialGoal.currentSavings) : '')
    setTargetDate(initialGoal?.targetDate || getDefaultGoalDate(6))
    setError('')
  }, [open, initialGoal])

  useEffect(() => {
    if (!open) return undefined
    function handleKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  const previewTarget = Math.max(0, Number(targetAmount) || 0)
  const previewSavings = Math.max(0, Number(currentSavings) || 0)
  const preview = computeGoalMetrics({
    targetAmount: previewTarget,
    currentSavings: previewSavings,
    targetDate,
    contributions: [],
  })

  function handleSubmit(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    const targetVal = Number(targetAmount)
    const savingsVal = currentSavings.trim() === '' ? 0 : Number(currentSavings)

    if (!trimmedName) {
      setError('Enter a name for this savings goal.')
      return
    }
    if (targetAmount.trim() === '' || Number.isNaN(targetVal) || targetVal <= 0) {
      setError('Target amount must be greater than ₹0.')
      return
    }
    if (Number.isNaN(savingsVal) || savingsVal < 0) {
      setError('Current savings must be ₹0 or more.')
      return
    }
    if (!targetDate) {
      setError('Choose a target date.')
      return
    }

    try {
      onSave({
        name: trimmedName,
        targetAmount: Math.round(targetVal),
        currentSavings: Math.round(savingsVal),
        targetDate,
      })
    } catch (err) {
      setError(err.message || 'Could not save this goal.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="goal-modal-title" className="text-lg font-semibold text-slate-900">
              {isEdit ? 'Edit savings goal' : 'Create savings goal'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Set a ₹ target and deadline — we will calculate what to save monthly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="goal-name" className="text-sm font-medium text-slate-700">
              Goal name
            </label>
            <input
              id="goal-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setError('')
              }}
              placeholder="e.g. New laptop, Goa trip, Bike down payment"
              autoFocus
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="goal-target" className="text-sm font-medium text-slate-700">
                Target amount (₹)
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                  ₹
                </span>
                <input
                  id="goal-target"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={targetAmount}
                  onChange={(event) => {
                    setTargetAmount(event.target.value)
                    setError('')
                  }}
                  placeholder="60000"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-7 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
                />
              </div>
            </div>

            <div>
              <label htmlFor="goal-current" className="text-sm font-medium text-slate-700">
                Current savings (₹)
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                  ₹
                </span>
                <input
                  id="goal-current"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={currentSavings}
                  onChange={(event) => {
                    setCurrentSavings(event.target.value)
                    setError('')
                  }}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-7 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="goal-date" className="text-sm font-medium text-slate-700">
              Target date
            </label>
            <input
              id="goal-date"
              type="date"
              value={targetDate}
              onChange={(event) => {
                setTargetDate(event.target.value)
                setError('')
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>

          {previewTarget > 0 && (
            <div className="rounded-xl border border-teal-100 bg-teal-50/70 px-3.5 py-3 text-xs text-slate-700">
              <div className="flex items-center justify-between">
                <span>Remaining to save</span>
                <strong className="text-slate-900">{formatINR(preview.remainingAmount)}</strong>
              </div>
              {!preview.isComplete && targetDate && (
                <div className="mt-1 flex items-center justify-between">
                  <span>{preview.isOverdue ? 'Due now' : 'Monthly savings needed'}</span>
                  <strong className="text-teal-800">
                    {formatINR(preview.monthlyRequired, { fractionDigits: 0 })}
                    {preview.isOverdue ? '' : '/mo'}
                  </strong>
                </div>
              )}
            </div>
          )}

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              {isEdit ? 'Save changes' : 'Create goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
