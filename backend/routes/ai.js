import express from 'express'
import { SarvamAiLogger } from '../services/sarvamAiLogger.js'

const router = express.Router()
const SARVAM_API_BASE = 'https://api.sarvam.ai'

const CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Entertainment',
  'Healthcare',
  'Education',
  'Other',
]

const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Other']

const ALLOWED_LANGUAGE_CODES = new Set([
  'auto',
  'hi-IN',
  'bn-IN',
  'kn-IN',
  'ml-IN',
  'mr-IN',
  'or-IN',
  'pa-IN',
  'ta-IN',
  'te-IN',
  'en-IN',
  'gu-IN',
  'as-IN',
  'ur-IN',
  'ne-IN',
  'kok-IN',
  'ks-IN',
  'sd-IN',
  'sa-IN',
  'sat-IN',
  'mni-IN',
  'brx-IN',
  'mai-IN',
  'doi-IN',
])

const MIME_TO_EXT = {
  'audio/webm': 'webm',
  'video/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/opus': 'opus',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
  'audio/aiff': 'aiff',
  'audio/x-aiff': 'aiff',
}

async function requestSarvam(path, { body, timeoutMs = 60_000 } = {}) {
  const startedAt = Date.now()
  const apiKey = process.env.SARVAM_API_KEY
  if (!apiKey) {
    const error = new Error('Missing SARVAM_API_KEY in backend/.env')
    error.statusCode = 500
    SarvamAiLogger.log({
      path,
      statusCode: 500,
      durationMs: Date.now() - startedAt,
      request: body,
      response: { error: error.message },
    })
    throw error
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  const isFormData = body instanceof FormData
  let statusCode = 0
  let responseBody = null

  try {
    const response = await fetch(`${SARVAM_API_BASE}/${path}`, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      },
      body: isFormData ? body : JSON.stringify(body),
      signal: controller.signal,
    })
    statusCode = response.status
    const responseText = await response.text()
    try {
      responseBody = responseText ? JSON.parse(responseText) : null
    } catch {
      responseBody = responseText
    }

    if (!response.ok) {
      const responseMessage =
        responseBody && typeof responseBody === 'object'
          ? responseBody.message || responseBody.error || responseBody.detail
          : responseBody
      const error = new Error(
        typeof responseMessage === 'string' ? responseMessage : `Sarvam API returned ${response.status}.`,
      )
      error.statusCode = response.status
      throw error
    }

    if (!responseBody || typeof responseBody !== 'object') {
      throw new Error('Sarvam API returned an invalid response.')
    }
    return responseBody
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutError = new Error('Sarvam API request timed out.')
      timeoutError.statusCode = 504
      statusCode = 504
      responseBody = { error: timeoutError.message }
      throw timeoutError
    }
    statusCode = error.statusCode || statusCode || 500
    if (responseBody == null) {
      responseBody = { error: error.message }
    }
    throw error
  } finally {
    clearTimeout(timeout)
    try {
      SarvamAiLogger.log({
        path,
        statusCode,
        durationMs: Date.now() - startedAt,
        request: isFormData ? { formData: true } : body,
        response: responseBody,
      })
    } catch (error) {
      console.error('Failed to persist Sarvam AI log:', error)
    }
  }
}

function createAudioForm(body, filename, contentType, fields) {
  const form = new FormData()
  form.append('file', new Blob([body], { type: contentType }), filename)
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) {
      form.append(name, typeof value === 'object' ? JSON.stringify(value) : String(value))
    }
  }
  return form
}

function getTodayIST() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
}

function buildExpenseOutputRules(today) {
  return [
    'Write every value in English using Latin letters and digits.',
    `Today's date is ${today}. Resolve relative dates like "today" or "yesterday" against ${today}.`,
    'Return ONLY a single JSON object with these exact keys (use null when not mentioned):',
    '{',
    '  "amount": number | null (expense amount in INR as a plain positive number, no currency symbol or commas),',
    '  "description": string | null (short summary of what was bought or paid for, 2 to 8 words),',
    `  "category": string | null (must be exactly one of: ${CATEGORIES.join(', ')}),`,
    '  "date": string | null (ISO date YYYY-MM-DD, or null if no date was mentioned),',
    `  "paymentMethod": string | null (must be exactly one of: ${PAYMENT_METHODS.join(', ')}; treat GPay, PhonePe, Paytm, BHIM as UPI),`,
    '  "merchant": string | null (store, app, or payee name if mentioned, such as Swiggy, Zomato, DMart, IRCTC, Uber)',
    '}',
  ].join('\n')
}

function parseJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') return null
  const trimmed = rawText.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  const candidate = fenced ? fenced[1].trim() : trimmed
  try {
    const parsed = JSON.parse(candidate)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function matchEnumCaseInsensitive(value, allowed) {
  if (typeof value !== 'string') return ''
  const target = value.trim().toLowerCase()
  return allowed.find((item) => item.toLowerCase() === target) ?? ''
}

function normalizeExpense(raw) {
  if (!raw) {
    return {
      amount: '',
      description: '',
      category: '',
      date: '',
      paymentMethod: '',
      merchant: '',
    }
  }

  let amount = ''
  if (raw.amount !== null && raw.amount !== undefined && raw.amount !== '') {
    const numeric = Number(String(raw.amount).replace(/[₹,\s]/g, ''))
    if (Number.isFinite(numeric) && numeric > 0) {
      amount = numeric
    }
  }

  const rawDate = typeof raw.date === 'string' ? raw.date.trim() : ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : ''

  return {
    amount,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    category: matchEnumCaseInsensitive(raw.category, CATEGORIES),
    date,
    paymentMethod: matchEnumCaseInsensitive(raw.paymentMethod, PAYMENT_METHODS),
    merchant: typeof raw.merchant === 'string' ? raw.merchant.trim() : '',
  }
}

router.post(
  '/dictate-expense',
  express.raw({
    type: ['audio/*', 'video/webm', 'application/octet-stream'],
    limit: '10mb',
  }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Audio recording is empty.' })
      }
      if (req.body.length > 10_000_000) {
        return res.status(413).json({ error: 'Audio recording must be 10 MB or smaller.' })
      }

      const rawContentType = req.headers['content-type'] || 'audio/webm'
      const baseMime = rawContentType.split(';')[0].trim().toLowerCase()
      const ext = MIME_TO_EXT[baseMime] || 'webm'
      const contentType = MIME_TO_EXT[baseMime] ? baseMime : 'audio/webm'

      const requestedLang = typeof req.query.language_code === 'string' ? req.query.language_code : 'auto'
      const languageCode = ALLOWED_LANGUAGE_CODES.has(requestedLang) ? requestedLang : 'auto'

      const requestedToday = typeof req.query.today === 'string' ? req.query.today : ''
      const today = /^\d{4}-\d{2}-\d{2}$/.test(requestedToday) ? requestedToday : getTodayIST()

      const form = createAudioForm(req.body, `expense-recording.${ext}`, contentType, {
        language_code: languageCode,
        mode: languageCode === 'en-IN' ? 'transcribe' : 'codemix',
        style: {
          preset: 'clean',
          rules: 'Write every number and money amount as digits.',
        },
        output_rules: buildExpenseOutputRules(today),
      })
      const result = await requestSarvam('v2/dictate', { body: form })

      const parsedOutput = parseJsonObject(result.output?.text)
      const expense = normalizeExpense(parsedOutput)

      return res.json({
        request_id: result.request_id,
        model: result.model,
        language_code: result.language_code ?? null,
        transcript: result.transcript ?? '',
        text: result.text ?? '',
        degraded: result.degraded ?? null,
        output_degraded: result.output?.degraded ?? null,
        expense,
      })
    } catch (err) {
      if (err.statusCode) {
        console.error(`Sarvam Dictate error (${err.statusCode}):`, err.message)
        const status = err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 502
        return res.status(status).json({
          error:
            err.statusCode === 403
              ? 'Sarvam API key was rejected. Check SARVAM_API_KEY in backend/.env.'
              : err.statusCode === 429
                ? 'Sarvam rate limit reached. Please wait a moment and try again.'
                : err.message || 'Sarvam Dictate request failed.',
        })
      }

      console.error('Dictate expense error:', err)
      return res.status(err.statusCode || 500).json({
        error: err.message || 'Failed to process voice expense.',
      })
    }
  },
)

router.post('/budget-recommendations', async (req, res) => {
  try {
    const body = req.body ?? {}
    const categories = Array.isArray(body.categories) ? body.categories : []
    if (categories.length === 0) {
      return res.status(400).json({ error: 'Category spending data is required.' })
    }

    const sanitizedCategories = categories
      .filter((item) => item && CATEGORIES.includes(item.category))
      .map((item) => ({
        category: item.category,
        allocated: Math.max(0, Number(item.allocated) || 0),
        spent: Math.max(0, Number(item.spent) || 0),
        prevSpent: Math.max(0, Number(item.prevSpent) || 0),
        transactionCount: Math.max(0, Math.floor(Number(item.count) || 0)),
      }))

    if (sanitizedCategories.length === 0) {
      return res.status(400).json({ error: 'No valid expense categories were provided.' })
    }

    const overallBudget = Math.max(0, Number(body.overallBudget) || 0)
    const totalSpent = Math.max(0, Number(body.totalSpent) || 0)
    const projectedMonthEnd = Math.max(0, Number(body.projectedMonthEnd) || 0)
    const savingsGoal = Math.max(0, Number(body.savingsGoal) || 0)
    const monthlyIncome = Math.max(0, Number(body.monthlyIncome) || 0)
    const daysElapsed = Math.max(0, Math.floor(Number(body.daysElapsed) || 0))
    const totalDays = Math.max(1, Math.floor(Number(body.totalDays) || 30))
    const monthName = typeof body.monthLabel === 'string' ? body.monthLabel.slice(0, 40) : 'this month'

    const snapshot = {
      month: monthName,
      daysElapsed,
      totalDays,
      overallBudgetINR: overallBudget,
      totalSpentINR: totalSpent,
      projectedMonthEndINR: Math.round(projectedMonthEnd),
      monthlyIncomeINR: monthlyIncome || null,
      savingsGoalINR: savingsGoal || null,
      categories: sanitizedCategories,
    }

    const completion = await requestSarvam('v1/chat/completions', {
      body: {
        model: 'sarvam-105b',
        reasoning_effort: 'low',
        temperature: 0.4,
        max_tokens: 2048,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are PaisaPal, a practical Indian personal-finance budget advisor.',
              'Analyze the provided monthly spending snapshot (all amounts are in INR ₹).',
              'Suggest realistic, actionable monthly budget adjustments grounded strictly in the numbers given.',
              'Round suggested budgets to clean multiples of 100 or 500.',
              'Never invent spending that is not in the data.',
              'Return ONLY valid JSON with this exact shape:',
              '{',
              '  "summary": "2 concise sentences highlighting key risks, pace vs budget, and one realistic saving move using ₹ amounts.",',
              '  "overallSuggestedBudget": number (positive integer INR total monthly limit),',
              '  "recommendations": [',
              '    {',
              '      "category": "Food" | "Travel" | "Shopping" | "Bills" | "Entertainment" | "Healthcare" | "Education" | "Other",',
              '      "currentBudget": number,',
              '      "suggestedBudget": number,',
              '      "action": "increase" | "decrease" | "keep",',
              '      "reason": "One concise sentence referencing actual spent/previous-month ₹ figures."',
              '    }',
              '  ]',
              '}',
              'Include 3 to 6 most impactful categories in recommendations.',
            ].join('\n'),
          },
          {
            role: 'user',
            content: `Here is my spending snapshot:\n${JSON.stringify(snapshot, null, 2)}`,
          },
        ],
      },
    })

    const rawContent = completion.choices?.[0]?.message?.content ?? ''
    const parsed = parseJsonObject(rawContent)
    if (!parsed) {
      return res.status(502).json({
        error: 'Sarvam 105B returned an unreadable response. Please try again.',
      })
    }

    const currentBudgetByCategory = new Map(
      sanitizedCategories.map((item) => [item.category, item.allocated]),
    )

    const recommendations = Array.isArray(parsed.recommendations)
      ? parsed.recommendations
          .map((item) => {
            const category = matchEnumCaseInsensitive(item?.category, CATEGORIES)
            if (!category) return null
            const currentBudget = currentBudgetByCategory.get(category) ?? 0
            const suggestedNum = Math.round(Number(item?.suggestedBudget))
            if (!Number.isFinite(suggestedNum) || suggestedNum < 0) return null
            let action = 'keep'
            if (suggestedNum > currentBudget) action = 'increase'
            else if (suggestedNum < currentBudget) action = 'decrease'
            const reason =
              typeof item?.reason === 'string' && item.reason.trim()
                ? item.reason.trim()
                : `Adjust ${category} budget based on current spending pace.`
            return {
              category,
              currentBudget,
              suggestedBudget: suggestedNum,
              action,
              reason,
            }
          })
          .filter(Boolean)
      : []

    const rawOverall = Math.round(Number(parsed.overallSuggestedBudget))
    const overallSuggestedBudget =
      Number.isFinite(rawOverall) && rawOverall > 0 ? rawOverall : null

    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Review the suggested adjustments below based on your recent spending pace.'

    return res.json({
      model: completion.model || 'sarvam-105b',
      summary,
      overallSuggestedBudget,
      recommendations,
    })
  } catch (err) {
    if (err.statusCode) {
      console.error(`Sarvam 105B error (${err.statusCode}):`, err.message)
      const status = err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 502
      return res.status(status).json({
        error:
          err.statusCode === 403
            ? 'Sarvam API key was rejected. Check SARVAM_API_KEY in backend/.env.'
            : err.statusCode === 429
              ? 'Sarvam rate limit reached. Please wait a moment and try again.'
              : err.message || 'Sarvam 105B request failed.',
      })
    }

    console.error('Budget recommendation error:', err)
    return res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to generate AI budget recommendations.',
    })
  }
})

router.post('/emergency-fund-recommendations', async (req, res) => {
  try {
    const body = req.body ?? {}
    const monthlyEssentialExpenses = Math.max(0, Number(body.monthlyEssentialExpenses) || 0)
    const currentSavings = Math.max(0, Number(body.currentSavings) || 0)
    const targetMonths = [3, 6, 9].includes(Number(body.targetMonths)) ? Number(body.targetMonths) : 6
    const targetAmount = Math.max(0, Number(body.targetAmount) || monthlyEssentialExpenses * targetMonths)
    const remainingAmount = Math.max(0, targetAmount - currentSavings)
    const monthlyContribution = Math.max(0, Number(body.monthlyContribution) || 0)
    const overallBudget = Math.max(0, Number(body.overallBudget) || 0)
    const monthlyIncome = Math.max(0, Number(body.monthlyIncome) || 0)
    const savingsGoal = Math.max(0, Number(body.savingsGoal) || 0)
    const recentMonthSpent = Math.max(0, Number(body.recentMonthSpent) || 0)
    const essentialSpendThisMonth = Math.max(0, Number(body.essentialSpendThisMonth) || 0)
    const discretionarySpendThisMonth = Math.max(0, Number(body.discretionarySpendThisMonth) || 0)

    const topCategories = Array.isArray(body.topCategories)
      ? body.topCategories
          .filter((item) => item && CATEGORIES.includes(item.category))
          .slice(0, 5)
          .map((item) => ({
            category: item.category,
            spentINR: Math.max(0, Number(item.spent) || 0),
          }))
      : []

    const snapshot = {
      monthlyEssentialExpensesINR: monthlyEssentialExpenses,
      targetCoverageMonths: targetMonths,
      targetAmountINR: targetAmount,
      currentSavingsINR: currentSavings,
      remainingAmountINR: remainingAmount,
      plannedMonthlyContributionINR: monthlyContribution,
      overallMonthlyBudgetINR: overallBudget || null,
      monthlyIncomeINR: monthlyIncome || null,
      monthlySavingsGoalINR: savingsGoal || null,
      recentMonthTotalSpentINR: recentMonthSpent,
      essentialSpendThisMonthINR: essentialSpendThisMonth,
      discretionarySpendThisMonthINR: discretionarySpendThisMonth,
      topSpendingCategories: topCategories,
    }

    const completion = await requestSarvam('v1/chat/completions', {
      body: {
        model: 'sarvam-105b',
        reasoning_effort: 'low',
        temperature: 0.4,
        max_tokens: 2048,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are PaisaPal, a practical Indian personal-finance coach focused on emergency fund planning.',
              'Analyze the user snapshot (all amounts are in INR ₹).',
              'Give realistic, conservative guidance grounded strictly in the provided figures.',
              'Round recommendedMonthlyContribution to a clean multiple of 500 or 1000.',
              'recommendedTargetMonths must be 3, 6, or 9.',
              'Return ONLY valid JSON with this exact shape:',
              '{',
              '  "summary": "2 concise sentences evaluating current emergency fund readiness and realistic monthly pace using ₹ figures.",',
              '  "recommendedMonthlyContribution": number (non-negative integer INR),',
              '  "recommendedTargetMonths": 3 | 6 | 9,',
              '  "tips": [',
              '    {',
              '      "title": "Short 3-5 word heading",',
              '      "detail": "One actionable sentence referencing actual ₹ figures or spending categories."',
              '    }',
              '  ]',
              '}',
              'Include 3 to 4 concise tips.',
            ].join('\n'),
          },
          {
            role: 'user',
            content: `Here is my emergency fund and spending snapshot:\n${JSON.stringify(snapshot, null, 2)}`,
          },
        ],
      },
    })

    const rawContent = completion.choices?.[0]?.message?.content ?? ''
    const parsed = parseJsonObject(rawContent)
    if (!parsed) {
      return res.status(502).json({
        error: 'Sarvam 105B returned an unreadable response. Please try again.',
      })
    }

    const rawContrib = Math.round(Number(parsed.recommendedMonthlyContribution))
    const recommendedMonthlyContribution =
      Number.isFinite(rawContrib) && rawContrib >= 0 ? rawContrib : null

    const rawMonths = Number(parsed.recommendedTargetMonths)
    const recommendedTargetMonths = [3, 6, 9].includes(rawMonths) ? rawMonths : null

    const tips = Array.isArray(parsed.tips)
      ? parsed.tips
          .map((tip) => {
            const title = typeof tip?.title === 'string' ? tip.title.trim() : ''
            const detail = typeof tip?.detail === 'string' ? tip.detail.trim() : ''
            if (!title || !detail) return null
            return { title, detail }
          })
          .filter(Boolean)
          .slice(0, 5)
      : []

    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Review the suggested contribution pace and coverage tips below.'

    return res.json({
      model: completion.model || 'sarvam-105b',
      summary,
      recommendedMonthlyContribution,
      recommendedTargetMonths,
      tips,
    })
  } catch (err) {
    if (err.statusCode) {
      console.error(`Sarvam 105B error (${err.statusCode}):`, err.message)
      const status = err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 502
      return res.status(status).json({
        error:
          err.statusCode === 403
            ? 'Sarvam API key was rejected. Check SARVAM_API_KEY in backend/.env.'
            : err.statusCode === 429
              ? 'Sarvam rate limit reached. Please wait a moment and try again.'
              : err.message || 'Sarvam 105B request failed.',
      })
    }

    console.error('Emergency fund recommendation error:', err)
    return res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to generate emergency fund recommendations.',
    })
  }
})

const TRANSLATE_LANGUAGE_CODES = new Set([
  'en-IN',
  'ta-IN',
  'hi-IN',
  'te-IN',
  'kn-IN',
  'ml-IN',
  'mr-IN',
  'bn-IN',
  'gu-IN',
  'pa-IN',
  'od-IN',
  'as-IN',
  'brx-IN',
  'doi-IN',
  'kok-IN',
  'ks-IN',
  'mai-IN',
  'mni-IN',
  'ne-IN',
  'sa-IN',
  'sat-IN',
  'sd-IN',
  'ur-IN',
])

const translationCache = new Map()
const MAX_CHUNK_CHARS = 1400
const MAX_TEXTS_PER_BATCH = 120

async function translateChunk(chunk, targetLanguage) {
  if (chunk.length === 1) {
    const res = await requestSarvam('translate', {
      body: {
        input: chunk[0].slice(0, 1950),
        source_language_code: 'en-IN',
        target_language_code: targetLanguage,
        model: 'sarvam-translate:v1',
        mode: 'formal',
        numerals_format: 'international',
      },
    })
    return [res.translated_text ?? chunk[0]]
  }

  // Batch multiple UI strings into one call separated by newlines.
  const joined = chunk.map((text) => text.replace(/\r?\n/g, ' ')).join('\n')
  const res = await requestSarvam('translate', {
    body: {
      input: joined,
      source_language_code: 'en-IN',
      target_language_code: targetLanguage,
      model: 'sarvam-translate:v1',
      mode: 'formal',
      numerals_format: 'international',
    },
  })

  const lines = (res.translated_text ?? '').split('\n').map((line) => line.trim())
  if (lines.length === chunk.length && lines.every(Boolean)) {
    return lines
  }

  // Fall back to individual calls if the model merged or split a line.
  const results = []
  for (let i = 0; i < chunk.length; i += 4) {
    const slice = chunk.slice(i, i + 4)
    const translatedSlice = await Promise.all(
      slice.map(async (text) => {
        const single = await requestSarvam('translate', {
          body: {
            input: text.slice(0, 1950),
            source_language_code: 'en-IN',
            target_language_code: targetLanguage,
            model: 'sarvam-translate:v1',
            mode: 'formal',
            numerals_format: 'international',
          },
        })
        return single.translated_text ?? text
      }),
    )
    results.push(...translatedSlice)
  }
  return results
}

router.post('/translate-batch', async (req, res) => {
  try {
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' ? req.body.targetLanguage.trim() : ''
    const rawTexts = Array.isArray(req.body?.texts) ? req.body.texts : []

    if (!TRANSLATE_LANGUAGE_CODES.has(targetLanguage)) {
      return res.status(400).json({ error: 'Unsupported target language code.' })
    }

    const uniqueTexts = [
      ...new Set(
        rawTexts
          .filter((item) => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0 && item.length <= 1950),
      ),
    ].slice(0, MAX_TEXTS_PER_BATCH)

    if (targetLanguage === 'en-IN' || uniqueTexts.length === 0) {
      const identity = {}
      uniqueTexts.forEach((text) => {
        identity[text] = text
      })
      return res.json({ model: 'sarvam-translate:v1', targetLanguage, translations: identity })
    }

    const translations = {}
    const missing = []

    uniqueTexts.forEach((text) => {
      const key = `${targetLanguage}::${text}`
      if (translationCache.has(key)) {
        translations[text] = translationCache.get(key)
      } else {
        missing.push(text)
      }
    })

    if (missing.length > 0) {
      const chunks = []
      let currentChunk = []
      let currentLength = 0

      missing.forEach((text) => {
        const cost = text.length + 1
        if (currentChunk.length > 0 && (currentLength + cost > MAX_CHUNK_CHARS || currentChunk.length >= 20)) {
          chunks.push(currentChunk)
          currentChunk = []
          currentLength = 0
        }
        currentChunk.push(text)
        currentLength += cost
      })
      if (currentChunk.length > 0) chunks.push(currentChunk)

      for (const chunk of chunks) {
        const translatedChunk = await translateChunk(chunk, targetLanguage)
        chunk.forEach((source, index) => {
          const translated = translatedChunk[index] || source
          translations[source] = translated
          translationCache.set(`${targetLanguage}::${source}`, translated)
        })
      }
    }

    return res.json({
      model: 'sarvam-translate:v1',
      targetLanguage,
      translations,
    })
  } catch (err) {
    if (err.statusCode) {
      console.error(`Sarvam Translate error (${err.statusCode}):`, err.message)
      const status = err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 502
      return res.status(status).json({
        error:
          err.statusCode === 403
            ? 'Sarvam API key was rejected. Check SARVAM_API_KEY in backend/.env.'
            : err.statusCode === 429
              ? 'Sarvam rate limit reached. Please wait a moment and try again.'
              : err.message || 'Sarvam Translate request failed.',
      })
    }

    console.error('Translate batch error:', err)
    return res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to translate text.',
    })
  }
})

router.post('/savings-goal-suggestions', async (req, res) => {
  try {
    const body = req.body ?? {}
    const rawGoals = Array.isArray(body.goals) ? body.goals : []
    if (rawGoals.length === 0) {
      return res.status(400).json({ error: 'Add at least one savings goal first.' })
    }

    const goals = rawGoals.slice(0, 12).map((goal) => ({
      name: typeof goal?.name === 'string' ? goal.name.slice(0, 60) : 'Goal',
      targetAmountINR: Math.max(0, Math.round(Number(goal?.targetAmount) || 0)),
      currentSavingsINR: Math.max(0, Math.round(Number(goal?.currentSavings) || 0)),
      remainingAmountINR: Math.max(0, Math.round(Number(goal?.remainingAmount) || 0)),
      targetDate: typeof goal?.targetDate === 'string' ? goal.targetDate.slice(0, 10) : null,
      monthlyRequiredINR: Math.max(0, Math.round(Number(goal?.monthlyRequired) || 0)),
      currentMonthlyRateINR: Math.max(0, Math.round(Number(goal?.currentMonthlyRate) || 0)),
      isOverdue: Boolean(goal?.isOverdue),
      isComplete: Boolean(goal?.isComplete),
    }))

    const topCategories = Array.isArray(body.topCategories)
      ? body.topCategories
          .filter((item) => item && CATEGORIES.includes(item.category))
          .slice(0, 5)
          .map((item) => ({
            category: item.category,
            spentINR: Math.max(0, Math.round(Number(item.spent) || 0)),
          }))
      : []

    const snapshot = {
      goals,
      monthlyIncomeINR: Math.max(0, Math.round(Number(body.monthlyIncome) || 0)) || null,
      overallMonthlyBudgetINR: Math.max(0, Math.round(Number(body.overallBudget) || 0)) || null,
      recentMonthSpentINR: Math.max(0, Math.round(Number(body.recentMonthSpent) || 0)),
      topSpendingCategories: topCategories,
    }

    const completion = await requestSarvam('v1/chat/completions', {
      body: {
        model: 'sarvam-105b',
        reasoning_effort: 'low',
        temperature: 0.4,
        max_tokens: 2048,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are PaisaPal, a practical Indian personal-finance coach helping users hit their savings goals.',
              'Analyze the user snapshot (all amounts are in INR ₹).',
              'Give realistic, prioritized saving suggestions grounded strictly in the provided goals and spending data.',
              'Return ONLY valid JSON with this exact shape:',
              '{',
              '  "summary": "2 concise sentences evaluating goal feasibility, priority, and monthly funding pace using ₹ amounts.",',
              '  "suggestions": [',
              '    {',
              '      "title": "Short 3-5 word heading",',
              '      "detail": "One actionable sentence referencing specific goal names, ₹ amounts, or spending categories."',
              '    }',
              '  ]',
              '}',
              'Include 3 to 4 practical suggestions.',
            ].join('\n'),
          },
          {
            role: 'user',
            content: `Here are my savings goals and spending summary:\n${JSON.stringify(snapshot, null, 2)}`,
          },
        ],
      },
    })

    const rawContent = completion.choices?.[0]?.message?.content ?? ''
    const parsed = parseJsonObject(rawContent)
    if (!parsed) {
      return res.status(502).json({
        error: 'Sarvam 105B returned an unreadable response. Please try again.',
      })
    }

    const suggestions = Array.isArray(parsed.suggestions)
      ? parsed.suggestions
          .map((item) => {
            const title = typeof item?.title === 'string' ? item.title.trim() : ''
            const detail = typeof item?.detail === 'string' ? item.detail.trim() : ''
            if (!title || !detail) return null
            return { title, detail }
          })
          .filter(Boolean)
          .slice(0, 5)
      : []

    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Review the saving suggestions below to stay on track for your target dates.'

    return res.json({
      model: completion.model || 'sarvam-105b',
      summary,
      suggestions,
    })
  } catch (err) {
    if (err.statusCode) {
      console.error(`Sarvam 105B error (${err.statusCode}):`, err.message)
      const status = err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 502
      return res.status(status).json({
        error:
          err.statusCode === 403
            ? 'Sarvam API key was rejected. Check SARVAM_API_KEY in backend/.env.'
            : err.statusCode === 429
              ? 'Sarvam rate limit reached. Please wait a moment and try again.'
              : err.message || 'Sarvam 105B request failed.',
      })
    }

    console.error('Savings goal suggestions error:', err)
    return res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to generate savings goal suggestions.',
    })
  }
})

function coachMoney(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? Math.min(Math.max(0, amount), 1_000_000_000) : 0
}

function coachText(value, maxLength = 180) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

function normalizeCoachSnapshot(raw) {
  const period = raw?.period && typeof raw.period === 'object' ? raw.period : {}
  const spending = raw?.spending && typeof raw.spending === 'object' ? raw.spending : {}
  const categoryBreakdown = Array.isArray(raw?.categoryBreakdown)
    ? raw.categoryBreakdown
        .filter((item) => item && CATEGORIES.includes(item.category))
        .slice(0, CATEGORIES.length)
        .map((item) => ({
          category: item.category,
          budgetINR: coachMoney(item.budget),
          spentINR: coachMoney(item.spent),
          previousMonthSpentINR: coachMoney(item.previousSpent),
          transactionCount: Math.min(100_000, Math.floor(coachMoney(item.transactionCount))),
        }))
    : []
  const savingsGoals = Array.isArray(raw?.savingsGoals)
    ? raw.savingsGoals.slice(0, 20).map((goal) => ({
        name: coachText(goal?.name, 80) || 'Unnamed goal',
        targetAmountINR: coachMoney(goal?.targetAmount),
        currentSavingsINR: coachMoney(goal?.currentSavings),
        targetDate: coachText(goal?.targetDate, 10) || null,
        progressPercent: Math.min(100, Math.floor(coachMoney(goal?.progressPercent))),
      }))
    : []
  const emergencyFund =
    raw?.emergencyFund && typeof raw.emergencyFund === 'object' ? raw.emergencyFund : {}
  const recentExpenses = Array.isArray(raw?.recentExpenses)
    ? raw.recentExpenses.slice(0, 10).map((expense) => ({
        amountINR: coachMoney(expense?.amount),
        category: CATEGORIES.includes(expense?.category) ? expense.category : 'Other',
        description: coachText(expense?.description, 80),
        merchant: coachText(expense?.merchant, 60),
        date: coachText(expense?.date, 10),
      }))
    : []

  return {
    period: {
      label: coachText(period.label, 40) || 'this month',
      start: coachText(period.start, 10),
      end: coachText(period.end, 10),
      daysElapsed: Math.min(31, Math.floor(coachMoney(period.daysElapsed))),
      totalDays: Math.min(31, Math.floor(coachMoney(period.totalDays))),
    },
    spending: {
      totalSpentINR: coachMoney(spending.totalSpent),
      previousMonthSpentINR: coachMoney(spending.previousMonthSpent),
      previousMonthTransactionCount: Math.min(
        100_000,
        Math.floor(coachMoney(spending.previousMonthTransactionCount)),
      ),
      monthlyBudgetINR: coachMoney(spending.monthlyBudget),
      monthlyIncomeINR: coachMoney(spending.monthlyIncome),
      monthlySavingsGoalINR: coachMoney(spending.monthlySavingsGoal),
      projectedMonthEndINR: coachMoney(spending.projectedMonthEnd),
      transactionCount: Math.min(100_000, Math.floor(coachMoney(spending.transactionCount))),
    },
    categoryBreakdown,
    savingsGoals,
    emergencyFund: {
      configured: Boolean(emergencyFund.configured),
      monthlyEssentialExpensesINR: coachMoney(emergencyFund.monthlyEssentialExpenses),
      targetMonths: [3, 6, 9].includes(Number(emergencyFund.targetMonths))
        ? Number(emergencyFund.targetMonths)
        : 0,
      currentSavingsINR: coachMoney(emergencyFund.currentSavings),
      plannedMonthlyContributionINR: coachMoney(emergencyFund.monthlyContribution),
    },
    recentExpenses,
  }
}

function coachError(res, error, action) {
  if (error.statusCode) {
    console.error(`Sarvam financial coach ${action} error (${error.statusCode}):`, error.message)
    const status = error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 502
    return res.status(status).json({
      error:
        error.statusCode === 403
          ? 'Sarvam API key was rejected. Check SARVAM_API_KEY in backend/.env.'
          : error.statusCode === 429
            ? 'Sarvam rate limit reached. Please wait a moment and try again.'
            : error.message || `Sarvam financial coach ${action} failed.`,
    })
  }
  console.error(`Financial coach ${action} error:`, error)
  return res.status(error.statusCode || 500).json({
    error: error.message || `Could not complete financial coach ${action}.`,
  })
}

async function createCoachAudio(text) {
  try {
    const response = await requestSarvam('text-to-speech', {
      body: {
        text: text.slice(0, 2450),
        model: 'bulbul:v4-flash',
        language_code: 'en-IN',
        speaker: 'shubh_enhi_ads',
        pace: 1,
        pitch: 0,
        loudness: 1,
        output_audio_codec: 'wav',
      },
      timeoutMs: 120_000,
    })
    const candidates = [
      response?.audios,
      response?.data?.audios,
      response?.audio,
      response?.data?.audio,
    ]
    const audioValue = candidates
      .flatMap((candidate) => (Array.isArray(candidate) ? candidate : [candidate]))
      .find((item) => typeof item === 'string' || typeof item?.data === 'string')
    if (!audioValue) return null

    const rawBase64 = typeof audioValue === 'string' ? audioValue : audioValue.data
    const audioBase64 = rawBase64.includes(',')
      ? rawBase64.slice(rawBase64.indexOf(',') + 1)
      : rawBase64
    return {
      base64: audioBase64,
      mime: response?.data?.audio_format || response?.audio_format || 'audio/wav',
    }
  } catch (error) {
    console.error('Sarvam Bulbul audio unavailable:', error.message)
    return null
  }
}

function coachReportSpeech(report, periodLabel) {
  const spokenItems = (items) =>
    items.slice(0, 2).map((item) => item.slice(0, 140)).join('. ')
  return [
    `Your PaisaPal financial check-in for ${periodLabel}.`,
    report.summary.slice(0, 900),
    `Achievements: ${spokenItems(report.achievements) || 'Keep tracking your finances to build a clear picture.'}`,
    `Worth a look: ${spokenItems(report.watchouts) || 'No specific concerns were found in the information available.'}`,
    `Small next steps: ${spokenItems(report.suggestions) || 'Keep logging your expenses and savings progress.'}`,
  ].join(' ')
}

router.post('/financial-coach/report', async (req, res) => {
  try {
    if (!req.body?.snapshot || typeof req.body.snapshot !== 'object') {
      return res.status(400).json({ error: 'Your financial snapshot is required to build a report.' })
    }

    const snapshot = normalizeCoachSnapshot(req.body.snapshot)
    const completion = await requestSarvam('v1/chat/completions', {
      body: {
        model: 'sarvam-105b',
        reasoning_effort: 'low',
        temperature: 0.3,
        max_tokens: 1200,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are PaisaPal, a warm, practical Indian financial coach. Be supportive and non-judgmental.',
              'Analyze only the supplied user data. All monetary values are Indian rupees (INR, ₹). Never invent missing figures or assume an unconfigured fund/goal exists.',
              'Compare current spending with the previous month and the user’s actual budgets when the values are available. Highlight genuine achievements, risks, and a few small, realistic improvements.',
              'If the previousMonthTransactionCount is zero, explain that the previous month has no logged expenses and do not claim a spending increase or decrease. If there are no current expense records, say there is not enough logged spending to draw conclusions. Clearly distinguish projections from actual totals.',
              'Return ONLY valid JSON with this shape:',
              '{"summary":"2-4 friendly sentences grounded in the data","achievements":["..."],"watchouts":["..."],"suggestions":["..."]}',
              'Use concise, specific language. Arrays may be empty when the data does not support a claim.',
            ].join('\n'),
          },
          { role: 'user', content: `Monthly financial snapshot:\n${JSON.stringify(snapshot)}` },
        ],
      },
      timeoutMs: 120_000,
    })

    const parsed = parseJsonObject(completion.choices?.[0]?.message?.content ?? '')
    if (!parsed || typeof parsed.summary !== 'string' || !parsed.summary.trim()) {
      return res.status(502).json({ error: 'Sarvam 105B returned an unreadable report. Please try again.' })
    }

    const report = {
      summary: coachText(parsed.summary, 1200),
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements.map((item) => coachText(item, 300)).filter(Boolean).slice(0, 5)
        : [],
      watchouts: Array.isArray(parsed.watchouts)
        ? parsed.watchouts.map((item) => coachText(item, 300)).filter(Boolean).slice(0, 5)
        : [],
      suggestions: Array.isArray(parsed.suggestions)
        ? parsed.suggestions.map((item) => coachText(item, 300)).filter(Boolean).slice(0, 5)
        : [],
    }
    const audio = await createCoachAudio(coachReportSpeech(report, snapshot.period.label))

    return res.json({
      model: completion.model || 'sarvam-105b',
      speechModel: 'bulbul:v4-flash',
      period: snapshot.period.label,
      ...report,
      audioBase64: audio?.base64 || null,
      audioMime: audio?.mime || null,
    })
  } catch (error) {
    return coachError(res, error, 'report')
  }
})

router.post(
  '/financial-coach/transcribe',
  express.raw({ type: ['audio/*', 'video/webm', 'application/octet-stream'], limit: '10mb' }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Audio recording is empty.' })
      }

      const rawContentType = req.headers['content-type'] || 'audio/webm'
      const baseMime = rawContentType.split(';')[0].trim().toLowerCase()
      const ext = MIME_TO_EXT[baseMime] || 'webm'
      const contentType = MIME_TO_EXT[baseMime] ? baseMime : 'audio/webm'
      const requestedLanguage =
        typeof req.query.language_code === 'string' ? req.query.language_code : 'unknown'
      const languageCode =
        requestedLanguage === 'unknown' ||
        (requestedLanguage !== 'auto' && ALLOWED_LANGUAGE_CODES.has(requestedLanguage))
          ? requestedLanguage
          : 'unknown'
      const form = createAudioForm(req.body, `coach-recording.${ext}`, contentType, {
        model: 'saaras:v4',
        mode: 'transcribe',
        language_code: languageCode,
      })
      const result = await requestSarvam('speech-to-text', { body: form })
      const transcript = coachText(result.data?.transcript ?? result.transcript, 2000)
      if (!transcript) {
        return res.status(422).json({ error: 'I could not hear a question. Please try recording again.' })
      }
      return res.json({ model: 'saaras:v4', transcript })
    } catch (error) {
      return coachError(res, error, 'transcription')
    }
  },
)

router.post('/financial-coach/conversation', async (req, res) => {
  try {
    const body = req.body ?? {}
    if (!body.snapshot || typeof body.snapshot !== 'object') {
      return res.status(400).json({ error: 'Your financial snapshot is required for a contextual reply.' })
    }
    const message = coachText(body.message, 1500)
    if (!message) return res.status(400).json({ error: 'Ask your coach a question first.' })

    const snapshot = normalizeCoachSnapshot(body.snapshot)
    const history = Array.isArray(body.history)
      ? body.history
          .slice(-12)
          .filter((item) => ['user', 'assistant'].includes(item?.role))
          .map((item) => ({
            role: item.role,
            content: coachText(item.content, 1500),
          }))
          .filter((item) => item.content)
      : []
    if (
      history.length > 0 &&
      history[history.length - 1].role === 'user' &&
      history[history.length - 1].content === message
    ) {
      history.pop()
    }

    const completion = await requestSarvam('v1/chat/completions', {
      body: {
        model: 'sarvam-105b',
        reasoning_effort: 'low',
        temperature: 0.4,
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content: [
              'You are PaisaPal, a friendly, patient Indian personal-finance coach.',
              'Answer the user’s question using the financial snapshot and conversation history. The amounts are INR (₹). Be concise and conversational, as your answer will be spoken aloud.',
              'Use only facts present in the snapshot; do not make up transactions, income, budgets, goal progress, or emergency fund details. Say when a detail is unavailable.',
              'If previousMonthTransactionCount is zero, there are no previous-month expense records to compare.',
              'Offer practical, non-judgmental education, not guaranteed outcomes or professional financial advice. Keep the discussion focused on the user’s finances.',
              `Snapshot for ${snapshot.period.label}:\n${JSON.stringify(snapshot)}`,
            ].join('\n'),
          },
          ...history,
          { role: 'user', content: message },
        ],
      },
      timeoutMs: 120_000,
    })

    const answer = coachText(completion.choices?.[0]?.message?.content, 2800)
    if (!answer) return res.status(502).json({ error: 'Sarvam 105B returned an empty reply. Please try again.' })
    const audio = await createCoachAudio(answer)

    return res.json({
      model: completion.model || 'sarvam-105b',
      speechModel: 'bulbul:v4-flash',
      answer,
      audioBase64: audio?.base64 || null,
      audioMime: audio?.mime || null,
    })
  } catch (error) {
    return coachError(res, error, 'conversation')
  }
})

export default router
