import { useState } from 'react'
import { AlertTriangle, Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { CATEGORY_COLORS } from '../../constants/finance'
import { getThresholdMeta } from '../../utils/budget'
import { formatINR, formatPercent } from '../../utils/format'

export function CategoryBudgetsCard({
  rows,
  monthProgress,
  onSaveCategoryBudget,
  onDeleteCategoryBudget,
}) {
  const [editingCategory, setEditingCategory] = useState(null)
  const [editDraft, setEditDraft] = useState('')
  const [editError, setEditError] = useState('')

  const [newCategory, setNewCategory] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [addError, setAddError] = useState('')
  const [savingKey, setSavingKey] = useState(null)

  const activeRows = rows.filter((row) => row.allocated > 0)
  const availableToAdd = rows.filter((row) => row.allocated === 0)
  const unbudgetedSpend = availableToAdd.filter((row) => row.spent > 0)

  const effectiveNewCategory =
    newCategory && availableToAdd.some((row) => row.category === newCategory)
      ? newCategory
      : availableToAdd[0]?.category ?? ''

  function startEdit(row) {
    setEditingCategory(row.category)
    setEditDraft(String(row.allocated))
    setEditError('')
  }

  async function handleSaveEdit(event, category) {
    event.preventDefault()
    const amount = Number(editDraft)
    if (editDraft.trim() === '' || Number.isNaN(amount) || amount <= 0) {
      setEditError('Enter an amount greater than ₹0 (or delete this budget).')
      return
    }
    setSavingKey(category)
    try {
      await onSaveCategoryBudget(category, Math.round(amount))
      setEditingCategory(null)
      setEditError('')
    } catch (err) {
      setEditError(err.message || 'Failed to update budget.')
    } finally {
      setSavingKey(null)
    }
  }

  async function handleDelete(category) {
    setSavingKey(category)
    try {
      await onDeleteCategoryBudget(category)
      if (editingCategory === category) {
        setEditingCategory(null)
      }
    } finally {
      setSavingKey(null)
    }
  }

  async function handleAdd(event) {
    event.preventDefault()
    setAddError('')
    if (!effectiveNewCategory) return
    const amount = Number(newAmount)
    if (newAmount.trim() === '' || Number.isNaN(amount) || amount <= 0) {
      setAddError('Enter a monthly limit greater than ₹0.')
      return
    }
    setSavingKey('__new__')
    try {
      await onSaveCategoryBudget(effectiveNewCategory, Math.round(amount))
      setNewAmount('')
      setNewCategory('')
    } catch (err) {
      setAddError(err.message || 'Could not create category budget.')
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Category-wise budgets</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Create, edit, or delete limits across all 8 categories. Warnings appear at 75%, 90%, and 100%.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          {activeRows.length} / {rows.length} set
        </span>
      </div>

      {availableToAdd.length > 0 && (
        <form
          onSubmit={handleAdd}
          className="mt-4 flex flex-wrap items-end gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
        >
          <div className="min-w-[140px] flex-1">
            <label htmlFor="add-budget-category" className="text-xs font-medium text-slate-600">
              Category
            </label>
            <select
              id="add-budget-category"
              value={effectiveNewCategory}
              onChange={(event) => {
                setNewCategory(event.target.value)
                setAddError('')
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            >
              {availableToAdd.map((row) => (
                <option key={row.category} value={row.category}>
                  {row.category}
                  {row.spent > 0 ? ` (${formatINR(row.spent)} spent)` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[140px] flex-1">
            <label htmlFor="add-budget-amount" className="text-xs font-medium text-slate-600">
              Monthly limit (₹)
            </label>
            <input
              id="add-budget-amount"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={newAmount}
              onChange={(event) => {
                setNewAmount(event.target.value)
                setAddError('')
              }}
              placeholder="e.g. 5000"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>
          <button
            type="submit"
            disabled={savingKey === '__new__'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Add budget
          </button>
          {addError && <p className="w-full text-xs text-rose-600">{addError}</p>}
        </form>
      )}

      {activeRows.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
          <p className="text-sm font-medium text-slate-700">No category budgets created yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Use the form above to add monthly ₹ limits for Food, Travel, Shopping, and more.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {activeRows.map((row) => {
            const meta = getThresholdMeta(row.threshold)
            const isEditing = editingCategory === row.category
            const barColor = row.threshold === 'ok' ? CATEGORY_COLORS[row.category] : undefined
            const projectedOver =
              monthProgress.status === 'current' &&
              row.spent > 0 &&
              row.projectedSpent > row.allocated

            return (
              <li
                key={row.category}
                className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[row.category] }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-slate-900">{row.category}</span>
                    {meta.badge && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${meta.badgeClass}`}
                      >
                        <AlertTriangle className="h-3 w-3" />
                        {meta.label} · {meta.badge}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      {row.count} txn{row.count === 1 ? '' : 's'}
                    </span>
                  </div>

                  {!isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <span className="mr-1 text-sm font-medium text-slate-700">
                        {formatINR(row.spent)}{' '}
                        <span className="font-normal text-slate-400">
                          / {formatINR(row.allocated)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(row)}
                        disabled={savingKey === row.category}
                        aria-label={`Edit ${row.category} budget`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row.category)}
                        disabled={savingKey === row.category}
                        aria-label={`Delete ${row.category} budget`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(event) => handleSaveEdit(event, row.category)}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <div className="relative">
                        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-slate-400">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          value={editDraft}
                          onChange={(event) => {
                            setEditDraft(event.target.value)
                            setEditError('')
                          }}
                          aria-label={`New budget for ${row.category}`}
                          autoFocus
                          className="w-28 rounded-lg border border-slate-200 py-1 pr-2 pl-6 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingKey === row.category}
                        aria-label={`Save ${row.category} budget`}
                        className="rounded-lg bg-teal-700 p-1.5 text-white hover:bg-teal-800 disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(null)
                          setEditError('')
                        }}
                        aria-label={`Cancel editing ${row.category} budget`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  )}
                </div>

                {isEditing && editError && (
                  <p className="mt-1.5 text-xs text-rose-600">{editError}</p>
                )}

                <div className="relative mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      barColor ? '' : meta.barClass
                    }`}
                    style={{
                      width: `${Math.min(Math.max(row.percent, 0), 100)}%`,
                      backgroundColor: barColor,
                    }}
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

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className={meta.textClass}>
                    {row.remaining < 0
                      ? `Exceeded by ${formatINR(Math.abs(row.remaining))} (${formatPercent(row.percent, 0)})`
                      : `${formatINR(row.remaining)} left · ${formatPercent(row.percent, 0)} used`}
                  </span>
                  <span className="text-slate-400">
                    {projectedOver
                      ? `Forecast: ${formatINR(row.projectedSpent, { fractionDigits: 0 })}`
                      : row.prevSpent > 0
                        ? `Last month: ${formatINR(row.prevSpent)}`
                        : 'No spend last month'}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {unbudgetedSpend.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <p className="font-medium">Spending without a budget limit</p>
          <p className="mt-1">
            {unbudgetedSpend
              .map((row) => `${row.category}: ${formatINR(row.spent)}`)
              .join(' · ')}
            . Add a limit above to track warnings for these categories.
          </p>
        </div>
      )}
    </section>
  )
}
