import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExpenseForm } from '../components/expense/ExpenseForm'
import { NaturalLanguageEntry } from '../components/expense/NaturalLanguageEntry'
import { useToast } from '../context/ToastContext'
import { useTransactions } from '../context/TransactionContext'

export function ExpensePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { transactions, addTransaction, editTransaction, loading } = useTransactions()
  const [extractedPatch, setExtractedPatch] = useState(null)

  const existing = id ? transactions.find((item) => item.id === id) : null
  const isEdit = Boolean(id)

  async function handleSubmit(payload) {
    if (isEdit) {
      await editTransaction(id, payload)
      toast.success('Expense updated.')
    } else {
      await addTransaction(payload)
      toast.success('Expense saved.')
    }
    navigate('/')
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Loading…</p>
  }

  if (isEdit && !existing) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-xl font-semibold">Expense not found</h1>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-4 text-sm text-teal-700"
        >
          Back to dashboard
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-medium text-teal-700">Expense entry</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          {isEdit ? 'Edit expense' : 'Add an expense'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500">
          Log what you spent in a minute, or describe it in plain language. Review the details before
          they hit your dashboard.
        </p>
      </header>

      {!isEdit && <NaturalLanguageEntry onExtracted={setExtractedPatch} />}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-900">Expense details</h2>
        <ExpenseForm
          initialValues={existing}
          extractedPatch={extractedPatch}
          submitLabel={isEdit ? 'Update Expense' : 'Save Expense'}
          onSubmit={handleSubmit}
          onCancel={() => navigate(-1)}
        />
      </section>
    </div>
  )
}
