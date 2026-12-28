import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { BudgetPage } from './pages/BudgetPage'
import { DashboardPage } from './pages/DashboardPage'
import { EmergencyFundPage } from './pages/EmergencyFundPage'
import { ExpensePage } from './pages/ExpensePage'
import { FinancialCoachPage } from './pages/FinancialCoachPage'
import { AiLogsPage } from './pages/AiLogsPage'
import { SavingsGoalsPage } from './pages/SavingsGoalsPage'
import { TransactionsPage } from './pages/TransactionsPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/budgets" element={<BudgetPage />} />
        <Route path="/savings-goals" element={<SavingsGoalsPage />} />
        <Route path="/emergency-fund" element={<EmergencyFundPage />} />
        <Route path="/financial-coach" element={<FinancialCoachPage />} />
        <Route path="/admin/logs" element={<AiLogsPage />} />
        <Route path="/expenses/new" element={<ExpensePage />} />
        <Route path="/expenses/:id/edit" element={<ExpensePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
