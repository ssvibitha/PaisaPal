import { useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { formatDisplayDate } from '../../utils/dates'
import { formatINR, formatPercent } from '../../utils/format'
import { ConfirmDialog } from '../ui/ConfirmDialog'

export function GoalCard({ goal, metrics, onEdit, onDelete, onAddMoney, onWithdrawMoney }) {
  const [actionMode, setActionMode] = useState(null) // 'deposit' | 'withdrawal' | null
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const clampedPercent = Math.min(Math.max(metrics.percentComplete, 0), 100)

  function openAction(mode) {
    if (actionMode === mode) {
      setActionMode(null)
      return
    }
    setActionMode(mode)
    setAmount('')
    setNote('')
    setError('')
  }

  function handleActionSubmit(event) {
    event.preventDefault()
    setError('')
    const value = Number(amount)
    if (amount.trim() === '' || Number.isNaN(value) || value <= 0) {
      setError('Enter an amount greater than ₹0.')
      return
    }

    try {
      if (actionMode === 'withdrawal') {
        if (value > metrics.currentSavings) {
          setError(`Cannot withdraw more than ${formatINR(metrics.currentSavings)}.`)
          return
        }
        onWithdrawMoney(goal.id, { amount: value, note })
      } else {
        onAddMoney(goal.id, { amount: value, note })
      }
      setActionMode(null)
      setAmount('')
      setNote('')
    } catch (err) {
      setError(err.message || 'Could not update this goal.')
    }
  }

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-slate-900">{goal.name}</h3>
            {metrics.isComplete ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Completed
              </span>
            ) : metrics.isOverdue ? (
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                Past deadline
              </span>
            ) : null}
          </div>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            Target: {formatDisplayDate(goal.targetDate)}
            {!metrics.isComplete && !metrics.isOverdue && (
              <span className="text-slate-400">
                · {metrics.daysUntilDeadline}d left
              </span>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(goal)}
            aria-label={`Edit ${goal.name}`}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={`Delete ${goal.name}`}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className={`font-semibold ${metrics.isComplete ? 'text-emerald-700' : 'text-teal-800'}`}>
            {formatPercent(Math.min(metrics.percentComplete, 999), 0)} complete
          </span>
          <span className="text-slate-500">
            {formatINR(metrics.currentSavings)} / {formatINR(metrics.targetAmount)}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              metrics.isComplete ? 'bg-emerald-600' : 'bg-teal-600'
            }`}
            style={{ width: `${clampedPercent}%` }}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-slate-500">Remaining</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {metrics.isComplete ? formatINR(0) : formatINR(metrics.remainingAmount)}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-slate-500">
            {metrics.isOverdue ? 'Due now' : 'Monthly needed'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {metrics.isComplete
              ? '—'
              : `${formatINR(metrics.monthlyRequired, { fractionDigits: 0 })}${metrics.isOverdue ? '' : '/mo'}`}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs">
        <span className="text-slate-500">
          Est. completion:{' '}
          <strong className="text-slate-800">{metrics.estimatedCompletionLabel}</strong>
        </span>
        {metrics.currentMonthlyRate > 0 && !metrics.isComplete && (
          <span
            className={`font-medium ${
              metrics.onTrackForDeadline ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {formatINR(metrics.currentMonthlyRate, { fractionDigits: 0 })}/mo pace
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => openAction('deposit')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
            actionMode === 'deposit'
              ? 'bg-teal-800 text-white'
              : 'bg-teal-700 text-white hover:bg-teal-800'
          }`}
        >
          <ArrowDownLeft className="h-3.5 w-3.5" />
          Add money
        </button>
        <button
          type="button"
          onClick={() => openAction('withdrawal')}
          disabled={metrics.currentSavings === 0}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            actionMode === 'withdrawal'
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
          Withdraw
        </button>
      </div>

      {actionMode && (
        <form
          onSubmit={handleActionSubmit}
          className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3"
          noValidate
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">
              {actionMode === 'withdrawal' ? 'Withdraw from goal' : 'Add money to goal'}
            </p>
            <button
              type="button"
              onClick={() => setActionMode(null)}
              aria-label="Close form"
              className="rounded p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setError('')
                }}
                placeholder="Amount"
                aria-label="Amount in rupees"
                autoFocus
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-2.5 pl-6 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
              />
            </div>
            <input
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Note (optional)"
              aria-label="Note"
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            type="submit"
            className={`w-full rounded-lg py-1.5 text-xs font-medium text-white ${
              actionMode === 'withdrawal'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-teal-700 hover:bg-teal-800'
            }`}
          >
            {actionMode === 'withdrawal' ? 'Confirm withdrawal' : 'Confirm deposit'}
          </button>
        </form>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this savings goal?"
        message={`"${goal.name}" (${formatINR(metrics.currentSavings)} saved) will be removed permanently.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false)
          onDelete(goal.id)
        }}
      />
    </article>
  )
}
