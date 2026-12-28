import { useCallback, useState } from 'react'
import { Loader2, Mic, Sparkles, Square, X } from 'lucide-react'
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder'
import { dictateExpenseFromAudio, extractExpenseFromText } from '../../services/aiService'
import { toISODate } from '../../utils/dates'

const DICTATE_LANGUAGES = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'kn-IN', label: 'Kannada' },
  { code: 'ml-IN', label: 'Malayalam' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'bn-IN', label: 'Bengali' },
  { code: 'gu-IN', label: 'Gujarati' },
  { code: 'pa-IN', label: 'Punjabi' },
  { code: 'or-IN', label: 'Odia' },
]

const emptyFormPatch = {
  amount: '',
  description: '',
  category: '',
  date: '',
  paymentMethod: '',
  merchant: '',
}

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = String(seconds % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

function hasAnyExtractedField(expense) {
  return Object.values(expense ?? {}).some((value) => value !== '' && value != null)
}

export function NaturalLanguageEntry({ onExtracted }) {
  const [text, setText] = useState('')
  const [languageCode, setLanguageCode] = useState('auto')
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [dictating, setDictating] = useState(false)

  const processRecording = useCallback(
    async (audioBlob) => {
      if (!audioBlob) return

      setDictating(true)
      setStatus(null)

      const result = await dictateExpenseFromAudio(audioBlob, {
        languageCode,
        today: toISODate(),
      })

      setDictating(false)

      if (!result.ok) {
        setStatus({ type: 'error', message: result.error })
        return
      }

      const spokenText = (result.text || result.transcript || '').trim()
      if (!spokenText) {
        setStatus({
          type: 'info',
          message: 'No speech was detected in that recording. Try speaking closer to the mic.',
        })
        return
      }

      setText(spokenText)

      const expense = result.expense ?? emptyFormPatch
      if (hasAnyExtractedField(expense)) {
        onExtracted({
          amount: expense.amount ?? '',
          description: expense.description ?? '',
          category: expense.category ?? '',
          date: expense.date ?? '',
          paymentMethod: expense.paymentMethod ?? '',
          merchant: expense.merchant ?? '',
        })
        const langNote = result.languageCode ? ` (${result.languageCode})` : ''
        setStatus({
          type: 'success',
          message: `Dictated${langNote} and filled the form below. Review before saving.`,
        })
      } else {
        setStatus({
          type: 'info',
          message:
            result.outputDegraded || result.degraded
              ? 'Transcript captured, but structured extraction was skipped. Review or fill the fields below.'
              : 'Transcript captured, but no expense details were found. Try mentioning the amount, item, and payment method.',
        })
      }
    },
    [languageCode, onExtracted],
  )

  const recorder = useVoiceRecorder({ onAutoStop: processRecording })

  async function handleStartDictation() {
    setStatus(null)
    recorder.clearError()
    await recorder.startRecording()
  }

  async function handleStopAndFill() {
    const blob = await recorder.stopRecording()
    await processRecording(blob)
  }

  async function handleGenerate() {
    setLoading(true)
    setStatus(null)
    const result = await extractExpenseFromText(text)
    setLoading(false)

    if (result.error) {
      setStatus({ type: 'error', message: result.error })
      return
    }

    if (!result.connected) {
      setStatus({ type: 'info', message: result.message })
      return
    }

    const expense = result.expense ?? emptyFormPatch
    onExtracted({
      amount: expense.amount ?? '',
      description: expense.description ?? '',
      category: expense.category ?? '',
      date: expense.date ?? '',
      paymentMethod: expense.paymentMethod ?? '',
      merchant: expense.merchant ?? '',
    })
    setStatus({
      type: 'success',
      message: 'Details extracted. Review the form below before saving.',
    })
  }

  const busy = loading || dictating
  const displayError = status?.type === 'error' ? status.message : recorder.error

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Speak or type it naturally</h2>
            <p className="mt-1 text-sm text-slate-500">
              Dictate with Sarvam AI in English or any Indian language to auto-fill the form below.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="dictate-lang" className="sr-only">
            Dictation language
          </label>
          <select
            id="dictate-lang"
            value={languageCode}
            onChange={(event) => setLanguageCode(event.target.value)}
            disabled={recorder.isRecording || busy}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none ring-teal-700/20 focus:border-teal-700 focus:bg-white focus:ring-4 disabled:opacity-60"
          >
            {DICTATE_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label htmlFor="nl-expense" className="sr-only">
        Natural language expense
      </label>
      <textarea
        id="nl-expense"
        rows={3}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder='Say or type: "I spent ₹250 on lunch at Swiggy through UPI today."'
        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none ring-teal-700/20 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:ring-4"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        {!recorder.isRecording ? (
          <button
            type="button"
            onClick={handleStartDictation}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {dictating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Transcribing…
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                Dictate
              </>
            )}
          </button>
        ) : (
          <div className="inline-flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
              Recording {formatTimer(recorder.elapsedSeconds)} / {formatTimer(recorder.maxSeconds)}
            </span>
            <button
              type="button"
              onClick={handleStopAndFill}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop &amp; Fill
            </button>
            <button
              type="button"
              onClick={recorder.cancelRecording}
              aria-label="Cancel recording"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          disabled={busy || recorder.isRecording}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4 text-teal-700" />
          {loading ? 'Generating…' : 'Generate from Text'}
        </button>

        <p className="text-xs text-slate-400">Up to 30s per clip. Edit any field before saving.</p>
      </div>

      {displayError && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{displayError}</p>
      )}

      {status && status.type !== 'error' && (
        <p
          className={`mt-3 rounded-xl px-3 py-2 text-sm ${
            status.type === 'success' ? 'bg-teal-50 text-teal-800' : 'bg-sky-50 text-sky-800'
          }`}
        >
          {status.message}
        </p>
      )}
    </section>
  )
}
