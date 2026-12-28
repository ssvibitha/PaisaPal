import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, History } from 'lucide-react'
import { formatDisplayDate, toISODate } from '../../utils/dates'
import { formatINR } from '../../utils/format'

const WITHDRAWAL_REASONS = [
  'Medical emergency',
  'Home / vehicle repair',
  'Job loss / income gap',
  'Family emergency',
  'Urgent travel',
]

export function FundActivityCard({ currentSavings, transactions, onContribute, onWithdraw }) {
  const [mode, setMode] = useState('contribution')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(toISODate())
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  const isWithdraw = mode === 'withdrawal'

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setNote('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const numeric = Number(amount)
    if (amount.trim() === '' || Number.isNaN(numeric) || numeric <= 0) {
      setError('Enter an amount greater than ₹0.')
      return
    }

    try {
      if (isWithdraw) {
        if (numeric > currentSavings) {
          setError(`Cannot withdraw more than your available balance (${formatINR(currentSavings)}).`)
          return
        }
        if (!note.trim()) {
          setError('Please enter or select a reason for this withdrawal.')
          return
        }
        onWithdraw({ amount: numeric, date, reason: note.trim() })
      } else {
        onContribute({ amount: numeric, date, note: note.trim() })
      }
      setAmount('')
      setNote('')
      setDate(toISODate())
    } catch (err) {
      setError(err.message || 'Could not record transaction.')
    }
  }

  const filteredTransactions = transactions.filter((item) => {
    if (filter === 'contributions') return item.type === 'contribution' || item.type === 'initial'
    if (filter === 'withdrawals') return item.type === 'withdrawal'
    return true
  })

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Fund activity &amp; history</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Track manual contributions and emergency withdrawals. Kept completely separate from your ordinary expenses.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => switchMode('contribution')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              !isWithdraw
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            Add contribution
          </button>
          <button
            type="button"
            onClick={() => switchMode('withdrawal')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              isWithdraw
                ? 'bg-white text-rose-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Withdraw money
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
        noValidate
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ef-txn-amount" className="text-xs font-medium text-slate-600">
              {isWithdraw ? 'Withdrawal amount (₹)' : 'Contribution amount (₹)'}
            </label>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">
                ₹
              </span>
              <input
                id="ef-txn-amount"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setError('')
                }}
                placeholder={isWithdraw ? 'e.g. 5000' : 'e.g. 3000'}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-7 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ef-txn-date" className="text-xs font-medium text-slate-600">
              Date
            </label>
            <input
              id="ef-txn-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ef-txn-note" className="text-xs font-medium text-slate-600">
            {isWithdraw ? 'Withdrawal reason (required)' : 'Note (optional)'}
          </label>
          <input
            id="ef-txn-note"
            type="text"
            value={note}
            onChange={(event) => {
              setNote(event.target.value)
              setError('')
            }}
            placeholder={
              isWithdraw
                ? 'Describe the emergency reason'
                : 'e.g. Monthly savings transfer'
            }
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-teal-700/20 focus:border-teal-700 focus:ring-4"
          />
          {isWithdraw && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WITHDRAWAL_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => {
                    setNote(reason)
                    setError('')
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    note === reason
                      ? 'bg-rose-600 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 ring-inset hover:bg-slate-100'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && <p className="text-xs text-rose-600">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="submit"
            disabled={isWithdraw && currentSavings === 0}
            className={`rounded-xl px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${
              isWithdraw ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-700 hover:bg-teal-800'
            }`}
          >
            {isWithdraw ? 'Record withdrawal' : 'Record contribution'}
          </button>
          <p className="text-[11px] text-slate-400">
            Local tracker only — no bank transfer is made.
          </p>
        </div>
      </form>

      <div className="mt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
            <History className="h-4 w-4 text-slate-400" />
            Transaction history ({filteredTransactions.length})
          </div>
          <div className="flex items-center gap-1 text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'contributions', label: 'Deposits' },
              { id: 'withdrawals', label: 'Withdrawals' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            No emergency fund entries yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
            {filteredTransactions.map((entry) => {
              const withdrawal = entry.type === 'withdrawal'
              return (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        withdrawal
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {withdrawal ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : (
                        <ArrowDownLeft className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <p className="font-medium text-slate-800">{entry.note}</p>
                      <p className="text-xs text-slate-400">
                        {formatDisplayDate(entry.date)} ·{' '}
                        {entry.type === 'initial'
                          ? 'Opening balance'
                          : withdrawal
                            ? 'Withdrawal'
                            : 'Contribution'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p
                      className={`font-semibold ${
                        withdrawal ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {withdrawal ? '−' : '+'}
                      {formatINR(entry.amount)}
                    </p>
                    {typeof entry.balanceAfter === 'number' && (
                      <p className="text-[11px] text-slate-400">
                        Balance: {formatINR(entry.balanceAfter)}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
