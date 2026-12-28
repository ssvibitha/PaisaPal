import { useCallback, useEffect, useState } from 'react'
import { FileClock, RefreshCw } from 'lucide-react'
import { getAiLogs } from '../services/adminService'

function formatTimestamp(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(value))
}

export function AiLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadLogs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setLogs(await getAiLogs())
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not load Sarvam AI logs.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">Server logs</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold text-slate-900">
            <FileClock className="h-6 w-6 text-teal-700" />
            Sarvam AI logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Outbound API calls recorded by the backend.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!error && loading && logs.length === 0 ? (
        <p className="text-sm text-slate-500">Loading logs...</p>
      ) : logs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-medium text-slate-800">No Sarvam AI calls recorded yet</p>
          <p className="mt-1 text-sm text-slate-500">Use an AI feature, then refresh this page.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <article key={log.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                  {log.method}
                </span>
                <code className="break-all text-xs text-slate-700">{log.path}</code>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${log.statusCode < 400 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {log.statusCode}
                </span>
                <span className="text-slate-500">{log.durationMs} ms</span>
                <span className="ml-auto text-slate-500">{formatTimestamp(log.createdAt)}</span>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {[
                  ['Request', log.request],
                  ['Response', log.response],
                ].map(([title, value]) => (
                  <details key={title}>
                    <summary className="cursor-pointer text-sm font-medium text-teal-800">{title}</summary>
                    <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-slate-950 p-3 text-xs leading-5 text-slate-100">
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  </details>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
