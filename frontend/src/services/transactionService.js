import { STORAGE_KEYS } from '../constants/finance'
import { SEED_TRANSACTIONS } from '../data/seedTransactions'
import { readJson, writeJson } from './storage'

function delay(value) {
  return Promise.resolve(value)
}

function loadTransactions() {
  const stored = readJson(STORAGE_KEYS.transactions, null)
  if (!stored) {
    writeJson(STORAGE_KEYS.transactions, SEED_TRANSACTIONS)
    return [...SEED_TRANSACTIONS]
  }
  return stored
}

function persist(transactions) {
  writeJson(STORAGE_KEYS.transactions, transactions)
  return transactions
}

export async function listTransactions() {
  return delay(loadTransactions())
}

export async function getTransaction(id) {
  const transactions = loadTransactions()
  return delay(transactions.find((item) => item.id === id) ?? null)
}

export async function createTransaction(payload) {
  const transactions = loadTransactions()
  const now = new Date().toISOString()
  const transaction = {
    id: crypto.randomUUID(),
    amount: Number(payload.amount),
    description: payload.description.trim(),
    category: payload.category,
    date: payload.date,
    paymentMethod: payload.paymentMethod,
    merchant: payload.merchant?.trim() ?? '',
    createdAt: now,
    updatedAt: now,
  }
  persist([transaction, ...transactions])
  return delay(transaction)
}

export async function updateTransaction(id, payload) {
  const transactions = loadTransactions()
  const index = transactions.findIndex((item) => item.id === id)
  if (index === -1) {
    throw new Error('Transaction not found')
  }
  const updated = {
    ...transactions[index],
    amount: Number(payload.amount),
    description: payload.description.trim(),
    category: payload.category,
    date: payload.date,
    paymentMethod: payload.paymentMethod,
    merchant: payload.merchant?.trim() ?? '',
    updatedAt: new Date().toISOString(),
  }
  const next = [...transactions]
  next[index] = updated
  persist(next)
  return delay(updated)
}

export async function deleteTransaction(id) {
  const transactions = loadTransactions()
  persist(transactions.filter((item) => item.id !== id))
  return delay({ id })
}
