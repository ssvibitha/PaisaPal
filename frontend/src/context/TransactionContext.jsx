import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as transactionService from '../services/transactionService'
import * as budgetService from '../services/budgetService'

const TransactionContext = createContext(null)

export function TransactionProvider({ children }) {
  const [transactions, setTransactions] = useState([])
  const [budgets, setBudgets] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [items, budgetMap] = await Promise.all([
          transactionService.listTransactions(),
          budgetService.getBudgets(),
        ])
        if (!active) return
        setTransactions(items)
        setBudgets(budgetMap)
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const addTransaction = useCallback(async (payload) => {
    const created = await transactionService.createTransaction(payload)
    setTransactions((current) => [created, ...current])
    return created
  }, [])

  const editTransaction = useCallback(async (id, payload) => {
    const updated = await transactionService.updateTransaction(id, payload)
    setTransactions((current) => current.map((item) => (item.id === id ? updated : item)))
    return updated
  }, [])

  const removeTransaction = useCallback(async (id) => {
    await transactionService.deleteTransaction(id)
    setTransactions((current) => current.filter((item) => item.id !== id))
  }, [])

  const updateBudgets = useCallback(async (next) => {
    const saved = await budgetService.saveBudgets(next)
    setBudgets(saved)
    return saved
  }, [])

  const value = useMemo(
    () => ({
      transactions,
      budgets,
      loading,
      error,
      addTransaction,
      editTransaction,
      removeTransaction,
      updateBudgets,
    }),
    [transactions, budgets, loading, error, addTransaction, editTransaction, removeTransaction, updateBudgets],
  )

  return <TransactionContext.Provider value={value}>{children}</TransactionContext.Provider>
}

export function useTransactions() {
  const context = useContext(TransactionContext)
  if (!context) {
    throw new Error('useTransactions must be used within TransactionProvider')
  }
  return context
}
