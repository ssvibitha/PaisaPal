import { Bell, Plus, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { formatLongDate } from '../../utils/dates'

export function DashboardHeader({ userName = 'Riya' }) {
  const navigate = useNavigate()

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Welcome back, {userName}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{formatLongDate()}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/expenses/new')}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Add Expense
        </button>
        <button
          type="button"
          className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-teal-600" />
        </button>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-50 text-teal-800">
            <UserRound className="h-4 w-4" />
          </span>
          <div className="hidden sm:block">
            <p className="text-sm font-medium leading-4">Riya</p>
            <p className="text-xs text-slate-500">Student</p>
          </div>
        </div>
      </div>
    </header>
  )
}
