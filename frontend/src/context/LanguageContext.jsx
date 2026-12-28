import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { STORAGE_KEYS, UI_LANGUAGES } from '../constants/finance'
import { translateTextsBatch } from '../services/aiService'
import { readJson, writeJson } from '../services/storage'

const LanguageContext = createContext(null)

const ASCII_LETTER_RE = /[A-Za-z]/
const VALID_CODES = new Set(UI_LANGUAGES.map((lang) => lang.code))
const MAX_BATCH_SIZE = 100
const SKIP_SELECTOR = 'script, style, noscript, svg, code, pre, textarea, [data-no-translate]'

function isTranslatableText(raw) {
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 500) return false
  if (!ASCII_LETTER_RE.test(trimmed)) return false
  // Skip brand name and currency/code-like tokens.
  if (trimmed === 'PaisaPal') return false
  return true
}

function shouldSkipElement(element) {
  if (!element) return true
  return Boolean(element.closest?.(SKIP_SELECTOR))
}

function loadCachedMap(langCode) {
  if (langCode === 'en-IN') return {}
  const cached = readJson(`${STORAGE_KEYS.translationCachePrefix}${langCode}`, null)
  return cached && typeof cached === 'object' ? cached : {}
}

function saveCachedMap(langCode, mapObj) {
  if (langCode === 'en-IN') return
  try {
    writeJson(`${STORAGE_KEYS.translationCachePrefix}${langCode}`, mapObj)
  } catch {
    // Ignore storage quota errors silently; in-memory cache still works.
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.language)
      return saved && VALID_CODES.has(saved) ? saved : 'en-IN'
    } catch {
      return 'en-IN'
    }
  })
  const [translating, setTranslating] = useState(false)
  const [error, setError] = useState('')

  const originalTextMapRef = useRef(new WeakMap())
  const appliedTextMapRef = useRef(new WeakMap())
  const originalPlaceholderMapRef = useRef(new WeakMap())
  const appliedPlaceholderMapRef = useRef(new WeakMap())
  const cacheRef = useRef({})
  const inFlightKeysRef = useRef(new Set())
  const isApplyingRef = useRef(false)
  const activeLangRef = useRef(language)
  const debounceTimerRef = useRef(null)

  useEffect(() => {
    activeLangRef.current = language
  }, [language])

  const getLangCache = useCallback((langCode) => {
    if (!cacheRef.current[langCode]) {
      cacheRef.current[langCode] = loadCachedMap(langCode)
    }
    return cacheRef.current[langCode]
  }, [])

  const applyTranslationToNode = useCallback((node, sourceText, translatedText) => {
    const raw = node.nodeValue ?? ''
    const leading = raw.match(/^\s*/)?.[0] ?? ''
    const trailing = raw.match(/\s*$/)?.[0] ?? ''
    const nextValue = `${leading}${translatedText}${trailing}`
    if (node.nodeValue !== nextValue) {
      node.nodeValue = nextValue
    }
    appliedTextMapRef.current.set(node, nextValue)
    if (!originalTextMapRef.current.has(node)) {
      originalTextMapRef.current.set(node, sourceText)
    }
  }, [])

  const restoreEnglishDom = useCallback(() => {
    const root = document.getElementById('root')
    if (!root) return
    isApplyingRef.current = true
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node) {
        if (originalTextMapRef.current.has(node)) {
          const original = originalTextMapRef.current.get(node)
          if (node.nodeValue !== original) {
            node.nodeValue = original
          }
          appliedTextMapRef.current.delete(node)
        }
        node = walker.nextNode()
      }

      root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
        if (originalPlaceholderMapRef.current.has(el)) {
          const original = originalPlaceholderMapRef.current.get(el)
          if (el.getAttribute('placeholder') !== original) {
            el.setAttribute('placeholder', original)
          }
          appliedPlaceholderMapRef.current.delete(el)
        }
      })
    } finally {
      isApplyingRef.current = false
    }
  }, [])

  const translatePage = useCallback(
    async (targetLang) => {
      if (targetLang === 'en-IN') {
        restoreEnglishDom()
        return
      }

      const root = document.getElementById('root')
      if (!root) return

      const langCache = getLangCache(targetLang)
      const textTargets = []
      const placeholderTargets = []
      const missingSet = new Set()

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node) {
        const parent = node.parentElement
        if (parent && !shouldSkipElement(parent)) {
          const currentVal = node.nodeValue ?? ''
          const previouslyApplied = appliedTextMapRef.current.get(node)

          // If React updated this node with fresh content, capture the new English source.
          let originalRaw = originalTextMapRef.current.get(node)
          if (originalRaw === undefined || (previouslyApplied !== undefined && currentVal !== previouslyApplied)) {
            originalRaw = currentVal
            if (isTranslatableText(originalRaw)) {
              originalTextMapRef.current.set(node, originalRaw)
            } else {
              node = walker.nextNode()
              continue
            }
          }

          const key = originalRaw.trim()
          if (isTranslatableText(key)) {
            if (langCache[key]) {
              textTargets.push({ node, key, raw: originalRaw, translated: langCache[key] })
            } else if (!inFlightKeysRef.current.has(`${targetLang}::${key}`)) {
              textTargets.push({ node, key, raw: originalRaw, translated: null })
              missingSet.add(key)
            }
          }
        }
        node = walker.nextNode()
      }

      root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
        if (el.closest('[data-no-translate]')) return
        const current = el.getAttribute('placeholder') ?? ''
        const prevApplied = appliedPlaceholderMapRef.current.get(el)
        let original = originalPlaceholderMapRef.current.get(el)
        if (original === undefined || (prevApplied !== undefined && current !== prevApplied)) {
          original = current
          if (isTranslatableText(original)) {
            originalPlaceholderMapRef.current.set(el, original)
          } else {
            return
          }
        }
        const key = original.trim()
        if (isTranslatableText(key)) {
          if (langCache[key]) {
            placeholderTargets.push({ el, key, translated: langCache[key] })
          } else if (!inFlightKeysRef.current.has(`${targetLang}::${key}`)) {
            placeholderTargets.push({ el, key, translated: null })
            missingSet.add(key)
          }
        }
      })

      // Apply cached translations immediately.
      isApplyingRef.current = true
      try {
        textTargets.forEach((item) => {
          if (item.translated) {
            applyTranslationToNode(item.node, item.raw, item.translated)
          }
        })
        placeholderTargets.forEach((item) => {
          if (item.translated && item.el.getAttribute('placeholder') !== item.translated) {
            item.el.setAttribute('placeholder', item.translated)
            appliedPlaceholderMapRef.current.set(item.el, item.translated)
          }
        })
      } finally {
        isApplyingRef.current = false
      }

      const missing = [...missingSet]
      if (missing.length === 0) return

      setTranslating(true)
      setError('')

      try {
        for (let i = 0; i < missing.length; i += MAX_BATCH_SIZE) {
          const batch = missing.slice(i, i + MAX_BATCH_SIZE)
          batch.forEach((text) => inFlightKeysRef.current.add(`${targetLang}::${text}`))

          const result = await translateTextsBatch(batch, targetLang)

          batch.forEach((text) => inFlightKeysRef.current.delete(`${targetLang}::${text}`))

          if (activeLangRef.current !== targetLang) return

          if (!result.ok) {
            setError(result.error)
            return
          }

          Object.entries(result.translations).forEach(([src, tr]) => {
            if (tr && typeof tr === 'string') {
              langCache[src] = tr
            }
          })
          saveCachedMap(targetLang, langCache)

          isApplyingRef.current = true
          try {
            textTargets.forEach((item) => {
              const translated = langCache[item.key]
              if (translated && item.node.isConnected) {
                applyTranslationToNode(item.node, item.raw, translated)
              }
            })
            placeholderTargets.forEach((item) => {
              const translated = langCache[item.key]
              if (translated && item.el.isConnected) {
                item.el.setAttribute('placeholder', translated)
                appliedPlaceholderMapRef.current.set(item.el, translated)
              }
            })
          } finally {
            isApplyingRef.current = false
          }
        }
      } finally {
        if (activeLangRef.current === targetLang) {
          setTranslating(false)
        }
      }
    },
    [applyTranslationToNode, getLangCache, restoreEnglishDom],
  )

  const setLanguage = useCallback(
    async (nextLang) => {
      if (!VALID_CODES.has(nextLang)) return
      setError('')
      activeLangRef.current = nextLang
      setLanguageState(nextLang)
      document.documentElement.lang = nextLang
      try {
        localStorage.setItem(STORAGE_KEYS.language, nextLang)
      } catch {
        // Ignore storage errors.
      }
      if (nextLang === 'en-IN') {
        restoreEnglishDom()
        setTranslating(false)
        return
      }
      await translatePage(nextLang)
    },
    [restoreEnglishDom, translatePage],
  )

  // Initial translation on mount when user already picked a non-English language.
  useEffect(() => {
    document.documentElement.lang = language
    if (language === 'en-IN') return undefined
    const timer = window.setTimeout(() => {
      translatePage(language)
    }, 150)
    return () => window.clearTimeout(timer)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Re-translate automatically when navigating routes or when dynamic content mounts.
  useEffect(() => {
    if (language === 'en-IN') return undefined
    const root = document.getElementById('root')
    if (!root) return undefined

    const observer = new MutationObserver(() => {
      if (isApplyingRef.current || activeLangRef.current === 'en-IN') return
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = window.setTimeout(() => {
        if (activeLangRef.current !== 'en-IN') {
          translatePage(activeLangRef.current)
        }
      }, 250)
    })

    observer.observe(root, { childList: true, subtree: true, characterData: true })

    return () => {
      observer.disconnect()
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current)
      }
    }
  }, [language, translatePage])

  const clearError = useCallback(() => setError(''), [])

  const value = useMemo(
    () => ({
      language,
      languages: UI_LANGUAGES,
      translating,
      error,
      setLanguage,
      clearError,
    }),
    [language, translating, error, setLanguage, clearError],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }
  return context
}
