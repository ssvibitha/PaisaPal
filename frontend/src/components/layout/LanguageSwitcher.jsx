import { useEffect, useRef, useState } from 'react'
import { Check, Globe, Loader2 } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'

export function LanguageSwitcher() {
  const { language, languages, translating, error, setLanguage, clearError } = useLanguage()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const current = languages.find((item) => item.code === language) ?? languages[0]

  useEffect(() => {
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  function handleSelect(code) {
    setOpen(false)
    if (code !== language) {
      setLanguage(code)
    }
  }

  return (
    <div ref={containerRef} data-no-translate className="relative">
      <button
        type="button"
        onClick={() => {
          clearError()
          setOpen((prev) => !prev)
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change app language"
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900"
      >
        {translating ? (
          <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
        ) : (
          <Globe className="h-4 w-4 text-teal-700" />
        )}
        <span className="max-w-[96px] truncate">{current.nativeLabel}</span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select language"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
        >
          <div className="border-b border-slate-100 px-3.5 py-2.5">
            <p className="text-xs font-semibold text-slate-800">Display language</p>
            <p className="text-[11px] text-slate-400">Powered by Sarvam Translate</p>
          </div>
          <ul className="max-h-72 overflow-y-auto p-1.5">
            {languages.map((lang) => {
              const selected = lang.code === language
              return (
                <li key={lang.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelect(lang.code)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                      selected
                        ? 'bg-teal-50 font-medium text-teal-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      <span className="block leading-tight">{lang.nativeLabel}</span>
                      {lang.label !== lang.nativeLabel && (
                        <span className="text-[11px] text-slate-400">{lang.label}</span>
                      )}
                    </span>
                    {selected && <Check className="h-4 w-4 shrink-0 text-teal-700" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {error && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              className="font-semibold text-rose-800 hover:underline"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
