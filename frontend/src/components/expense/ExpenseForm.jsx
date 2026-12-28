import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES, PAYMENT_METHODS } from '../../constants/finance'
import { toISODate } from '../../utils/dates'

const emptyValues = {
  amount: '',
  description: '',
  category: '',
  date: toISODate(),
  paymentMethod: '',
  merchant: '',
}

function validate(values) {
  const errors = {}
  const amount = Number(values.amount)

  if (values.amount === '' || values.amount === null) {
    errors.amount = 'Enter the amount spent.'
  } else if (Number.isNaN(amount)) {
    errors.amount = 'Amount must be a number.'
  } else if (amount <= 0) {
    errors.amount = 'Amount must be greater than zero.'
  }

  if (!values.description.trim()) {
    errors.description = 'Add a short description so you remember this later.'
  }

  if (!values.category) {
    errors.category = 'Choose a category.'
  }

  if (!values.date) {
    errors.date = 'Pick the date of this expense.'
  }

  if (!values.paymentMethod) {
    errors.paymentMethod = 'Select how you paid.'
  }

  return errors
}

export function ExpenseForm({
  initialValues,
  extractedPatch,
  submitLabel = 'Save Expense',
  onSubmit,
  onCancel,
}) {
  const starting = useMemo(
    () => ({ ...emptyValues, ...initialValues, date: initialValues?.date || toISODate() }),
    [initialValues],
  )
  const [values, setValues] = useState(starting)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!extractedPatch) return
    setValues((current) => ({
      ...current,
      ...Object.fromEntries(
        Object.entries(extractedPatch).filter(([, value]) => value !== '' && value != null),
      ),
    }))
    setErrors({})
  }, [extractedPatch])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function resetForm() {
    setValues({ ...emptyValues, date: toISODate() })
    setErrors({})
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await onSubmit({
        ...values,
        amount: Number(values.amount),
        description: values.description.trim(),
        merchant: values.merchant.trim(),
      })
    } finally {
      setSubmitting(false)
    }
  }

  const fieldClass =
    'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none ring-teal-700/20 placeholder:text-slate-400 focus:border-teal-700 focus:ring-4'
  const errorClass = 'mt-1 text-xs text-red-600'

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="amount" className="text-sm font-medium text-slate-700">
            Amount (₹)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
              ₹
            </span>
            <input
              id="amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={values.amount}
              onChange={(event) => update('amount', event.target.value)}
              className={`${fieldClass} mt-0 pl-7 ${errors.amount ? 'border-red-300' : ''}`}
              placeholder="250"
            />
          </div>
          {errors.amount && <p className={errorClass}>{errors.amount}</p>}
        </div>

        <div>
          <label htmlFor="date" className="text-sm font-medium text-slate-700">
            Date
          </label>
          <input
            id="date"
            type="date"
            value={values.date}
            onChange={(event) => update('date', event.target.value)}
            className={`${fieldClass} ${errors.date ? 'border-red-300' : ''}`}
          />
          {errors.date && <p className={errorClass}>{errors.date}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="description" className="text-sm font-medium text-slate-700">
          Description
        </label>
        <input
          id="description"
          type="text"
          value={values.description}
          onChange={(event) => update('description', event.target.value)}
          className={`${fieldClass} ${errors.description ? 'border-red-300' : ''}`}
          placeholder="Lunch at the campus cafe"
        />
        {errors.description && <p className={errorClass}>{errors.description}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="category"
            value={values.category}
            onChange={(event) => update('category', event.target.value)}
            className={`${fieldClass} ${errors.category ? 'border-red-300' : ''}`}
          >
            <option value="">Select category</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {errors.category && <p className={errorClass}>{errors.category}</p>}
        </div>

        <div>
          <label htmlFor="paymentMethod" className="text-sm font-medium text-slate-700">
            Payment method
          </label>
          <select
            id="paymentMethod"
            value={values.paymentMethod}
            onChange={(event) => update('paymentMethod', event.target.value)}
            className={`${fieldClass} ${errors.paymentMethod ? 'border-red-300' : ''}`}
          >
            <option value="">Select method</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
          {errors.paymentMethod && <p className={errorClass}>{errors.paymentMethod}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="merchant" className="text-sm font-medium text-slate-700">
          Merchant <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input
          id="merchant"
          type="text"
          value={values.merchant}
          onChange={(event) => update('merchant', event.target.value)}
          className={fieldClass}
          placeholder="Swiggy, DMart, IRCTC…"
        />
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-70"
        >
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <button
          type="button"
          onClick={resetForm}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Reset
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
