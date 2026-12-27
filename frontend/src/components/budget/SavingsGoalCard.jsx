import { useState } from 'react'
import { Check, Pencil, Target, X } from 'lucide-react'
import { formatINR, formatPercent } from '../../utils/format'

export function SavingsGoalCard({ savings, monthlyIncome, onSaveSettings }) {
  const [editing, setEditing] = useState(false)
  const [goalDraft, setGoalDraft] = useState('')
  const [incomeDraft, setIncomeDraft] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function startEdit() {
    setGoalDraft(savings.goal > 0 ? String(savings.goal) : '')
    setIncomeDraft(monthlyIncome > 0 ? String(monthlyIncome) : '')
    setError('')
    setEditing(true)
  }

  async function handleSave(event) {
    event.preventDefault()
    const goal = goalDraft.trim() === '' ? 0 : Number(goalDraft)
    const income = incomeDraft.trim() === '' ? 0 : Number(incomeDraft)

    if (Number.isNaN(goal) || goal < 0) {
      setError('Savings target must be ₹0 or more.')
      return
    }
    if (Number.isNaN(income) || income < 0) {
      setError('Monthly income must be ₹0 or more.')
      return
    }

    setSaving(true)
    try {
      await onSaveSettings({
        savingsGoal: Math.round(goal),
        monthlyIncome: Math.round(income),
      })
      setEditing(false)
      setError('')
    } catch (err) {
      setError(err.message || 'Could not save savings goal.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Target className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Savings goal</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {savings.basis === 'income'
                ? 'Tracked against monthly income'
                : 'Based on remaining monthly budget'}
            </p>
          </div>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={startEdit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            {savings.goal > 0 ? 'Edit' : 'Set goal'}
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="mt-5 space-y-3">
          <div>
            <label htmlFor="savings-target" className="text-xs font-medium text-slate-600">
              Monthly savings target (₹)
            </label>
            <input
              id="savings-target"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={goalDraft}
              onChange={(event) => {
                setGoalDraft(event.target.value)
                setError('')
              }}
              placeholder="10000"
              autoFocus
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>
          <div>
            <label htmlFor="monthly-income" className="text-xs font-medium text-slate-600">
              Monthly income (₹) <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="monthly-income"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={incomeDraft}
              onChange={(event) => {
                setIncomeDraft(event.target.value)
                setError('')
              }}
              placeholder="Leave blank to use overall budget"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              Save goal
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false)
                setError('')
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
          </div>
        </form>
      ) : savings.goal === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">No savings target set</p>
          <p className="mt-1 text-xs text-slate-500">
            Set a monthly ₹ target to track how much you keep.
          </p>
          <button
            type="button"
            onClick={startEdit}
            className="mt-3 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
          >
            Set savings goal
          </button>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-500">Saved so far</p>
              <p
                className={`mt-1 text-xl font-semibold tracking-tight ${
                  savings.actualSaved < 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {formatINR(savings.actualSaved, { fractionDigits: 0 })}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-500">Monthly target</p>
              <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                {formatINR(savings.goal, { fractionDigits: 0 })}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span
                className={`font-medium ${
                  savings.goalMet ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {savings.goalMet
                  ? 'Goal reached!'
                  : `${formatPercent(Math.min(savings.percent, 999), 0)} of target`}
              </span>
              <span className="text-slate-400">
                {savings.goalMet
                  ? `${formatINR(savings.actualSaved - savings.goal, { fractionDigits: 0 })} extra`
                  : `${formatINR(savings.remainingToGoal, { fractionDigits: 0 })} to go`}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  savings.actualSaved < 0
                    ? 'bg-rose-500'
                    : savings.goalMet
                      ? 'bg-emerald-600'
                      : 'bg-teal-600'
                }`}
                style={{ width: `${Math.min(Math.max(savings.percent, 0), 100)}%` }}
              />
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Projected month-end savings:{' '}
            <strong
              className={
                savings.projectedOnTrack ? 'text-emerald-700' : 'text-amber-700'
              }
            >
              {formatINR(savings.projectedSaved, { fractionDigits: 0 })}
            </strong>
            {savings.basis === 'budget' && (
              <span className="block pt-0.5 text-slate-400">
                Add monthly income in Edit for exact savings tracking.
              </span>
            )}
          </p>
        </div>
      )}
    </section>
  )
}
