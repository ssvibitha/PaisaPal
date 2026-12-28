import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownAZ, Pencil, Search, Trash2 } from 'lucide-react'
import { CATEGORIES } from '../../constants/finance'
import { formatDisplayDate } from '../../utils/dates'
import { formatINR } from '../../utils/format'
import { ConfirmDialog } from '../ui/ConfirmDialog'

export function TransactionList({ transactions, categoryFilter, onCategoryFilter, onDelete }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sort, setSort] = useState('date-desc')
  const [pendingDelete, setPendingDelete] = useState(null)

  const rows = useMemo(() => {
    let next = [...transactions]
    if (query.trim()) {
      const needle = query.trim().toLowerCase()
      next = next.filter(
        (item) =>
          item.description.toLowerCase().includes(needle) ||
          item.merchant.toLowerCase().includes(needle) ||
          item.category.toLowerCase().includes(needle),
      )
    }
    if (categoryFilter) {
      next = next.filter((item) => item.category === categoryFilter)
    }
    if (dateFrom) next = next.filter((item) => item.date >= dateFrom)
    if (dateTo) next = next.filter((item) => item.date <= dateTo)

    next.sort((a, b) => {
      if (sort === 'amount-asc') return a.amount - b.amount
      if (sort === 'amount-desc') return b.amount - a.amount
      if (sort === 'date-asc') return a.date.localeCompare(b.date)
      return b.date.localeCompare(a.date)
    })
    return next
  }, [transactions, query, categoryFilter, dateFrom, dateTo, sort])

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent transactions</h2>
          <p className="text-sm text-slate-500">{rows.length} matching this view</p>
        </div>
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search description or merchant"
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-teal-700"
          />
        </div>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          value={categoryFilter ?? ''}
          onChange={(event) => onCategoryFilter(event.target.value || null)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(event) => setDateFrom(event.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          aria-label="From date"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(event) => setDateTo(event.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          aria-label="To date"
        />
        <label className="relative">
          <ArrowDownAZ className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm"
            aria-label="Sort transactions"
          >
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="amount-desc">Amount: high to low</option>
            <option value="amount-asc">Amount: low to high</option>
          </select>
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
              <th className="py-2 font-medium">Description</th>
              <th className="py-2 font-medium">Category</th>
              <th className="py-2 font-medium">Date</th>
              <th className="py-2 font-medium">Payment</th>
              <th className="py-2 font-medium text-right">Amount</th>
              <th className="py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  No transactions match these filters.
                </td>
              </tr>
            ) : (
              rows.map((item) => (
                <tr key={item.id} className="border-b border-slate-50 last:border-0">
                  <td className="py-3">
                    <p className="font-medium text-slate-800">{item.description}</p>
                    {item.merchant && <p className="text-xs text-slate-400">{item.merchant}</p>}
                  </td>
                  <td className="py-3 text-slate-600">{item.category}</td>
                  <td className="py-3 text-slate-600">{formatDisplayDate(item.date)}</td>
                  <td className="py-3 text-slate-600">{item.paymentMethod}</td>
                  <td className="py-3 text-right font-medium text-slate-900">{formatINR(item.amount)}</td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/expenses/${item.id}/edit`)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        aria-label={`Edit ${item.description}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                        aria-label={`Delete ${item.description}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this expense?"
        message={
          pendingDelete
            ? `${pendingDelete.description} for ${formatINR(pendingDelete.amount)} will be removed.`
            : ''
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          await onDelete(pendingDelete.id)
          setPendingDelete(null)
        }}
      />
    </section>
  )
}
