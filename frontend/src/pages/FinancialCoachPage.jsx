import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bot,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react'
import { DEFAULT_BUDGET_SETTINGS } from '../constants/finance'
import { useTransactions } from '../context/TransactionContext'
import { useVoiceRecorder } from '../hooks/useVoiceRecorder'
import * as emergencyFundService from '../services/emergencyFundService'
import * as savingsGoalsService from '../services/savingsGoalsService'
import {
  getFinancialCoachReport,
  sendFinancialCoachMessage,
  transcribeFinancialCoachAudio,
} from '../services/aiService'
import * as budgetService from '../services/budgetService'
import { getMonthBounds, monthLabel, toISODate } from '../utils/dates'
import { computeGoalMetrics } from '../utils/savingsGoals'
import { formatINR } from '../utils/format'

function sum(items) {
  return items.reduce((total, item) => total + (Number(item.amount) || 0), 0)
}

function createFinancialSnapshot({ transactions, budgets, settings, goals, emergencyFund }) {
  const today = toISODate()
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const currentBounds = getMonthBounds(year, month)
  const previousDate = new Date(year, month - 2, 1)
  const previousBounds = getMonthBounds(previousDate.getFullYear(), previousDate.getMonth() + 1)
  const currentTransactions = transactions.filter(
    (item) => item.date >= currentBounds.start && item.date <= today,
  )
  const previousTransactions = transactions.filter(
    (item) => item.date >= previousBounds.start && item.date <= previousBounds.end,
  )
  const daysElapsed = Math.max(1, Number(today.slice(8, 10)))
  const daysInMonth = currentBounds.lastDay
  const totalSpent = sum(currentTransactions)
  const categoryBreakdown = Object.entries(budgets).map(([category, budget]) => {
    const currentCategory = currentTransactions.filter((item) => item.category === category)
    const previousCategory = previousTransactions.filter((item) => item.category === category)
    return {
      category,
      budget: Number(budget) || 0,
      spent: sum(currentCategory),
      previousSpent: sum(previousCategory),
      transactionCount: currentCategory.length,
    }
  })
  const categoryBudget = Object.values(budgets).reduce(
    (total, amount) => total + (Number(amount) || 0),
    0,
  )
  const recentExpenses = [...currentTransactions]
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 10)
    .map((item) => ({
      amount: Number(item.amount) || 0,
      category: item.category,
      description: item.description,
      date: item.date,
      merchant: item.merchant || '',
    }))

  return {
    period: {
      label: monthLabel(year, month),
      start: currentBounds.start,
      end: today,
      daysElapsed,
      totalDays: daysInMonth,
    },
    spending: {
      totalSpent,
      previousMonthSpent: sum(previousTransactions),
      previousMonthTransactionCount: previousTransactions.length,
      monthlyBudget: settings.monthlyLimit ?? categoryBudget,
      monthlyIncome: settings.monthlyIncome,
      monthlySavingsGoal: settings.savingsGoal,
      projectedMonthEnd: Math.round((totalSpent / daysElapsed) * daysInMonth),
      transactionCount: currentTransactions.length,
    },
    categoryBreakdown,
    savingsGoals: goals.map((goal) => ({
      name: goal.name,
      targetAmount: Number(goal.targetAmount) || 0,
      currentSavings: Number(goal.currentSavings) || 0,
      targetDate: goal.targetDate || null,
      progressPercent: Math.round(computeGoalMetrics(goal).percentComplete || 0),
    })),
    emergencyFund: {
      configured: Boolean(emergencyFund.configured),
      monthlyEssentialExpenses: Number(emergencyFund.monthlyEssentialExpenses) || 0,
      targetMonths: Number(emergencyFund.targetMonths) || 0,
      currentSavings: Number(emergencyFund.currentSavings) || 0,
      monthlyContribution: Number(emergencyFund.monthlyContribution) || 0,
    },
    recentExpenses,
  }
}

function audioUrlFromBase64(audioBase64, mime = 'audio/wav') {
  const bytes = Uint8Array.from(atob(audioBase64), (character) => character.charCodeAt(0))
  return URL.createObjectURL(new Blob([bytes], { type: mime }))
}

export function FinancialCoachPage() {
  const { transactions, budgets, loading, error: transactionError } = useTransactions()
  const [settings, setSettings] = useState(DEFAULT_BUDGET_SETTINGS)
  const [settingsLoading, setSettingsLoading] = useState(true)
  const [settingsError, setSettingsError] = useState('')
  const [goals] = useState(() => savingsGoalsService.listSavingsGoals())
  const [emergencyFund] = useState(() => emergencyFundService.getEmergencyFund())
  const [report, setReport] = useState(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [conversationActive, setConversationActive] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [audioKind, setAudioKind] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [spokenText, setSpokenText] = useState('')
  const audioRef = useRef(null)
  const audioUrlRef = useRef('')
  const autoPlayRef = useRef(false)
  const requestIdRef = useRef(0)
  const conversationActiveRef = useRef(true)
  const snapshot = useMemo(
    () => createFinancialSnapshot({ transactions, budgets, settings, goals, emergencyFund }),
    [transactions, budgets, settings, goals, emergencyFund],
  )

  const setAudio = useCallback((base64, autoPlay = false, kind = 'report', mime = 'audio/wav', text = '') => {
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current)
    audioUrlRef.current = base64 ? audioUrlFromBase64(base64, mime) : ''
    autoPlayRef.current = autoPlay
    setAudioKind(kind)
    setSpokenText(text)
    setAudioUrl(audioUrlRef.current)
    setIsPlaying(false)
    if (!base64 && autoPlay && text && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'en-IN'
      utterance.rate = 0.95
      utterance.onstart = () => setIsPlaying(true)
      utterance.onend = () => setIsPlaying(false)
      utterance.onerror = () => setIsPlaying(false)
      window.speechSynthesis.speak(utterance)
    }
  }, [])

  const handleCoachTurn = useCallback(
    async (question) => {
      const userMessage = { role: 'user', content: question }
      const history = [...messages, userMessage].slice(-20)
      setMessages((current) => [...current, userMessage])
      setDraft('')
      const requestId = requestIdRef.current
      const result = await sendFinancialCoachMessage({
        snapshot,
        message: question,
        history,
      })
      if (requestId !== requestIdRef.current) return
      if (!result.ok) {
        setError(result.error)
        setBusy(false)
        return
      }
      setMessages((current) => [...current, { role: 'assistant', content: result.answer }])
      setAudio(result.audioBase64, true, 'conversation', result.audioMime || 'audio/wav', result.answer)
      setBusy(false)
    },
    [messages, snapshot, setAudio],
  )

  const handleCapturedAudio = useCallback(async (audioBlob) => {
    if (!audioBlob || !conversationActiveRef.current) return
    const requestId = requestIdRef.current
    setBusy(true)
    setError('')
    const result = await transcribeFinancialCoachAudio(audioBlob)
    if (requestId !== requestIdRef.current) return
    if (!result.ok) {
      setError(result.error)
      setBusy(false)
      return
    }
    const question = result.transcript.trim()
    if (!question) {
      setError('I could not hear a question in that recording. Please try again.')
      setBusy(false)
      return
    }
    await handleCoachTurn(question)
  }, [handleCoachTurn])

  const recorder = useVoiceRecorder({ maxSeconds: 29, onAutoStop: handleCapturedAudio })

  useEffect(() => {
    let active = true
    budgetService
      .getBudgetSettings()
      .then((loaded) => {
        if (active) setSettings(loaded)
      })
      .catch((err) => {
        if (active) setSettingsError(err.message || 'Could not load your budget settings.')
      })
      .finally(() => {
        if (active) setSettingsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !audioUrl) return
    audio.load()
    if (autoPlayRef.current) {
      autoPlayRef.current = false
      audio.play().catch(() => {
        setError('Your browser could not play the response audio. Use the play control to try again.')
      })
    }
  }, [audioUrl])

  useEffect(
    () => () => {
      requestIdRef.current += 1
      window.speechSynthesis?.cancel()
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current)
    },
    [],
  )

  async function handleGenerateReport() {
    setReportLoading(true)
    setError('')
    const result = await getFinancialCoachReport(snapshot)
    setReportLoading(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setReport(result)
    const reportText = [
      result.summary,
      ...(result.achievements || []).slice(0, 2),
      ...(result.watchouts || []).slice(0, 2),
      ...(result.suggestions || []).slice(0, 2),
    ].join('. ')
    setAudio(result.audioBase64, false, 'report', result.audioMime || 'audio/wav', reportText)
  }

  async function handleRecordButton() {
    if (busy || !conversationActive) return
    if (recorder.isRecording) {
      const audioBlob = await recorder.stopRecording()
      if (audioBlob) await handleCapturedAudio(audioBlob)
      return
    }
    const started = await recorder.startRecording()
    if (started) setError('')
  }

  async function handleSendText(event) {
    event.preventDefault()
    const question = draft.trim()
    if (!question || busy || recorder.isRecording || !conversationActive) return
    setBusy(true)
    setError('')
    await handleCoachTurn(question)
  }

  function handleEndConversation() {
    requestIdRef.current += 1
    conversationActiveRef.current = false
    setConversationActive(false)
    if (recorder.isRecording) recorder.cancelRecording()
    if (audioRef.current) audioRef.current.pause()
    window.speechSynthesis?.cancel()
    setIsPlaying(false)
    setBusy(false)
  }

  function handleStartConversation() {
    conversationActiveRef.current = true
    setConversationActive(true)
    setError('')
  }

  async function handlePlayPause() {
    const audio = audioRef.current
    if (!audioUrl) {
      if (!spokenText || !('speechSynthesis' in window)) {
        setError('Read-aloud is not available in this browser.')
        return
      }
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel()
        setIsPlaying(false)
        return
      }
      const utterance = new SpeechSynthesisUtterance(spokenText)
      utterance.lang = 'en-IN'
      utterance.rate = 0.95
      utterance.onstart = () => setIsPlaying(true)
      utterance.onend = () => setIsPlaying(false)
      utterance.onerror = () => {
        setIsPlaying(false)
        setError('Your browser could not read this response aloud.')
      }
      window.speechSynthesis.speak(utterance)
      return
    }
    if (audio.paused) {
      try {
        await audio.play()
      } catch {
        setError('Your browser could not play this audio. Please try generating it again.')
      }
    } else {
      audio.pause()
    }
  }

  const pageError = transactionError || settingsError
  const greeting =
    messages.length === 0
      ? 'Hi! I’m your PaisaPal coach. Ask me about this month’s spending, budgets, savings goals, or emergency fund.'
      : ''

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">Talk to your finances</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Your AI financial coach
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            A friendly monthly check-in grounded in your PaisaPal expenses, budgets, savings goals, and emergency fund.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-3 py-1.5 text-xs font-medium text-teal-800">
          <Sparkles className="h-3.5 w-3.5" />
          Sarvam 105B · Saaras V4 · Bulbul V4
        </span>
      </header>

      {pageError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {pageError}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {snapshot.period.label} financial report
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Review your actual spending pace, budget progress, savings goals, and safety net — with practical next steps.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Your snapshot is sent to PaisaPal’s backend and Sarvam for coaching; the API key stays on the server.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {spokenText && report && audioKind === 'report' && (
              <button
                type="button"
                onClick={handlePlayPause}
                aria-label={isPlaying ? 'Pause report audio' : 'Play report audio'}
                className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-3.5 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Pause audio' : 'Listen to report'}
              </button>
            )}
            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={reportLoading || loading || settingsLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {reportLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {reportLoading ? 'Preparing report…' : report ? 'Refresh report' : 'Generate report'}
            </button>
          </div>
        </div>

        {report ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-teal-50/70 p-4">
              <p className="text-sm leading-6 text-slate-800">{report.summary}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {[
                ['Spent this month', formatINR(snapshot.spending.totalSpent)],
                [
                  'Monthly budget',
                  snapshot.spending.monthlyBudget > 0
                    ? `${formatINR(snapshot.spending.totalSpent)} / ${formatINR(snapshot.spending.monthlyBudget)}`
                    : 'Not set',
                ],
                [
                  'Previous month',
                  snapshot.spending.previousMonthTransactionCount > 0
                    ? formatINR(snapshot.spending.previousMonthSpent)
                    : 'Not logged',
                ],
                [
                  'Income entered',
                  snapshot.spending.monthlyIncome > 0
                    ? formatINR(snapshot.spending.monthlyIncome)
                    : 'Not entered',
                ],
                [
                  'Goal savings',
                  goals.length > 0
                    ? formatINR(goals.reduce((total, goal) => total + (Number(goal.currentSavings) || 0), 0))
                    : 'No goals yet',
                ],
                [
                  'Emergency fund',
                  emergencyFund.configured ? formatINR(emergencyFund.currentSavings) : 'Not set',
                ],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {[
                ['Achievements', report.achievements, 'text-emerald-800'],
                ['Worth a look', report.watchouts, 'text-amber-800'],
                ['Small next steps', report.suggestions, 'text-teal-800'],
              ].map(([title, items, color]) => (
                <div key={title} className="rounded-xl border border-slate-200 p-4">
                  <h3 className={`text-sm font-semibold ${color}`}>{title}</h3>
                  {items?.length ? (
                    <ul className="mt-2 space-y-2 text-sm leading-5 text-slate-600">
                      {items.map((item, index) => <li key={`${title}-${index}`}>{item}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm leading-5 text-slate-500">
                      {title === 'Achievements'
                        ? 'Keep building the picture by logging your finances.'
                        : 'No specific items to call out from the available data.'}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              Based on {snapshot.spending.transactionCount} expenses logged this month. AI guidance is educational, not financial advice.
            </p>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
            <p className="text-sm text-slate-600">
              Your report will use your current PaisaPal data. Nothing is pre-filled with sample financial figures.
            </p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Bot className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Talk it through</h2>
              <p className="text-xs text-slate-500">
                {recorder.isRecording
                  ? `Listening · ${recorder.elapsedSeconds}s`
                  : busy
                    ? 'Preparing a reply…'
                    : 'Voice replies play automatically; transcripts stay here.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePlayPause}
              disabled={!audioUrl && !spokenText}
              aria-label={isPlaying ? 'Pause audio' : 'Play latest audio'}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            {conversationActive ? (
              <button
                type="button"
                onClick={handleEndConversation}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <Square className="h-3.5 w-3.5" />
                End
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartConversation}
                className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800"
              >
                Continue
              </button>
            )}
          </div>
        </div>

        <div className="max-h-[28rem] min-h-48 space-y-4 overflow-y-auto bg-slate-50/70 px-4 py-5 sm:px-6">
          {greeting && (
            <div className="flex justify-start">
              <p className="max-w-[85%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700">
                {greeting}
              </p>
            </div>
          )}
          {messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[75%] ${
                  message.role === 'user'
                    ? 'rounded-tr-sm bg-teal-700 text-white'
                    : 'rounded-tl-sm border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {message.content}
                {message.role === 'assistant' && (
                  <span className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                    <Volume2 className="h-3 w-3" /> PaisaPal coach
                  </span>
                )}
              </div>
            </div>
          ))}
          {(busy || recorder.isRecording) && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                {recorder.isRecording ? `Listening · ${recorder.elapsedSeconds}s` : 'Thinking…'}
              </div>
            </div>
          )}
        </div>

        {recorder.error && (
          <p role="alert" className="border-t border-rose-100 bg-rose-50 px-5 py-2 text-sm text-rose-700">
            {recorder.error}
          </p>
        )}
        <div className="border-t border-slate-100 p-4 sm:p-5">
          <form onSubmit={handleSendText} className="flex flex-col gap-3 sm:flex-row">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={!conversationActive || busy || recorder.isRecording}
              rows={2}
              maxLength={1500}
              placeholder="Ask a question, or use the microphone to speak…"
              aria-label="Ask your financial coach"
              className="min-h-12 flex-1 resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
            />
            <div className="flex gap-2 sm:flex-col">
              <button
                type="button"
                onClick={handleRecordButton}
                disabled={!conversationActive || busy || !recorder.isSupported}
                aria-label={recorder.isRecording ? 'Stop recording and send question' : 'Start voice question'}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-40 ${
                  recorder.isRecording ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-700 hover:bg-teal-800'
                }`}
              >
                {recorder.isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {recorder.isRecording ? 'Stop & send' : 'Speak'}
              </button>
              <button
                type="submit"
                disabled={!conversationActive || busy || recorder.isRecording || !draft.trim()}
                aria-label="Send typed question"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-40"
              >
                <Send className="h-4 w-4" />
                Send text
              </button>
            </div>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Voice recording is sent to PaisaPal’s backend for Sarvam Saaras V4 transcription.</span>
            <span>Up to 29 seconds per voice question</span>
          </div>
        </div>
      </section>
      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        className="hidden"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      />
    </div>
  )
}
