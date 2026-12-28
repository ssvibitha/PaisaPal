import { useState } from 'react'
import { Bot, Send } from 'lucide-react'

const PLACEHOLDERS = [
  'Connect PaisaPal AI to compare this month with the last one.',
  'Personalised category alerts will appear here once insights are generated on the server.',
  'Budget warnings and saving ideas stay empty until the AI service is available.',
]

export function AiInsightsCard() {
  const [question, setQuestion] = useState('')
  const [reply, setReply] = useState(null)

  function handleAsk(event) {
    event.preventDefault()
    if (!question.trim()) return
    setReply(
      'Ask PaisaPal is not connected yet. Follow-up questions will be answered here after the backend AI endpoint is wired up.',
    )
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Bot className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">PaisaPal AI Insights</h2>
          <p className="text-sm text-slate-500">Prototype placeholders — not generated from your data</p>
        </div>
      </div>
      <ul className="space-y-2">
        {PLACEHOLDERS.map((item) => (
          <li key={item} className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {item}
          </li>
        ))}
      </ul>
      <form onSubmit={handleAsk} className="mt-4 flex gap-2">
        <label htmlFor="ask-paisapal" className="sr-only">
          Ask PaisaPal
        </label>
        <input
          id="ask-paisapal"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask PaisaPal a follow-up question"
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-700"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          <Send className="h-4 w-4" />
          Ask
        </button>
      </form>
      {reply && <p className="mt-3 rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-800">{reply}</p>}
    </section>
  )
}
