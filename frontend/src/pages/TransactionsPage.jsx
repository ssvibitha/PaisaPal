import { Link, useSearchParams } from 'react-router-dom'
import { PlusCircle } from 'lucide-react'
import { TransactionList } from '../components/dashboard/TransactionList'
import { useToast } from '../context/ToastContext'
import { useTransactions } from '../context/TransactionContext'
import { formatINR } from '../utils/format'
import { sumAmounts } from '../utils/metrics'

export function TransactionsPage() {
  const { transactions, loading, removeTransaction } = useTransactions()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const categoryFilter = searchParams.get('category') || null

  function handleCategoryFilter(nextCategory) {
    if (nextCategory) {
      setSearchParams({ category: nextCategory })
    } else {
      setSearchParams({})
    }
  }

  async function handleDelete(id) {
    await removeTransaction(id)
    toast.success('Expense deleted.')
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Loading your transactions…</p>
  }

  const totalSpent = sumAmounts(transactions)

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">Transactions</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            All transactions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {transactions.length} total expense{transactions.length === 1 ? '' : 's'} ·{' '}
            {formatINR(totalSpent)} spent overall
          </p>
        </div>

        <Link
          to="/expenses/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          <PlusCircle className="h-4 w-4" />
          Add expense
        </Link>
      </header>

      <TransactionList
        transactions={transactions}
        categoryFilter={categoryFilter}
        onCategoryFilter={handleCategoryFilter}
        onDelete={handleDelete}
      />
    </div>
  )
}
