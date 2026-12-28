import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function extractExpenseFromText(text) {
  const trimmed = text.trim()
  if (!trimmed) {
    return {
      connected: false,
      error: 'Please describe the expense first.',
    }
  }

  try {
    const { data } = await axios.post(`${API_BASE}/api/ai/extract-expense`, {
      text: trimmed,
    })
    return {
      connected: true,
      expense: data.expense ?? data,
    }
  } catch {
    return {
      connected: false,
      message:
        'Sarvam AI text extraction is not connected yet. Use the Dictate button to add an expense by voice.',
    }
  }
}

export async function dictateExpenseFromAudio(audioBlob, { languageCode = 'auto', today } = {}) {
  if (!audioBlob || audioBlob.size === 0) {
    return {
      ok: false,
      error: 'No audio was captured. Please try speaking again.',
    }
  }

  const params = new URLSearchParams()
  if (languageCode) params.set('language_code', languageCode)
  if (today) params.set('today', today)

  try {
    const { data } = await axios.post(
      `${API_BASE}/api/ai/dictate-expense?${params.toString()}`,
      audioBlob,
      {
        headers: {
          'Content-Type': audioBlob.type || 'audio/webm',
        },
        timeout: 65000,
      },
    )

    return {
      ok: true,
      transcript: data.transcript ?? '',
      text: data.text ?? '',
      model: data.model ?? '',
      languageCode: data.language_code ?? null,
      degraded: data.degraded ?? null,
      outputDegraded: data.output_degraded ?? null,
      expense: data.expense ?? {},
    }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) {
      return { ok: false, error: serverMessage }
    }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server and try again.`,
      }
    }
    return {
      ok: false,
      error: err.message || 'Voice dictation failed. Please try again.',
    }
  }
}

export async function getBudgetRecommendations(payload) {
  try {
    const { data } = await axios.post(`${API_BASE}/api/ai/budget-recommendations`, payload, {
      timeout: 65000,
    })
    return {
      ok: true,
      model: data.model || 'sarvam-105b',
      summary: data.summary ?? '',
      overallSuggestedBudget: data.overallSuggestedBudget ?? null,
      recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
    }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) {
      return { ok: false, error: serverMessage }
    }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server and try again.`,
      }
    }
    return {
      ok: false,
      error: err.message || 'Could not generate AI budget recommendations.',
    }
  }
}

export async function getEmergencyFundRecommendations(payload) {
  try {
    const { data } = await axios.post(`${API_BASE}/api/ai/emergency-fund-recommendations`, payload, {
      timeout: 65000,
    })
    return {
      ok: true,
      model: data.model || 'sarvam-105b',
      summary: data.summary ?? '',
      recommendedMonthlyContribution: data.recommendedMonthlyContribution ?? null,
      recommendedTargetMonths: data.recommendedTargetMonths ?? null,
      tips: Array.isArray(data.tips) ? data.tips : [],
    }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) {
      return { ok: false, error: serverMessage }
    }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server and try again.`,
      }
    }
    return {
      ok: false,
      error: err.message || 'Could not generate emergency fund recommendations.',
    }
  }
}

export async function translateTextsBatch(texts, targetLanguage) {
  try {
    const { data } = await axios.post(
      `${API_BASE}/api/ai/translate-batch`,
      { texts, targetLanguage },
      { timeout: 65000 },
    )
    return {
      ok: true,
      model: data.model || 'sarvam-translate:v1',
      translations: data.translations ?? {},
    }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) {
      return { ok: false, error: serverMessage }
    }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server to switch languages.`,
      }
    }
    return {
      ok: false,
      error: err.message || 'Could not translate the page.',
    }
  }
}

export async function getSavingsGoalSuggestions(payload) {
  try {
    const { data } = await axios.post(`${API_BASE}/api/ai/savings-goal-suggestions`, payload, {
      timeout: 65000,
    })
    return {
      ok: true,
      model: data.model || 'sarvam-105b',
      summary: data.summary ?? '',
      suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
    }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) {
      return { ok: false, error: serverMessage }
    }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server and try again.`,
      }
    }
    return {
      ok: false,
      error: err.message || 'Could not generate savings suggestions.',
    }
  }
}

export async function getFinancialCoachReport(snapshot) {
  try {
    const { data } = await axios.post(
      `${API_BASE}/api/ai/financial-coach/report`,
      { snapshot },
      { timeout: 120000 },
    )
    return { ok: true, ...data }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) return { ok: false, error: serverMessage }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server and try again.`,
      }
    }
    return { ok: false, error: err.message || 'Could not generate your financial report.' }
  }
}

export async function transcribeFinancialCoachAudio(audioBlob) {
  if (!audioBlob || audioBlob.size === 0) {
    return { ok: false, error: 'No audio was captured. Please try speaking again.' }
  }
  try {
    const { data } = await axios.post(
      `${API_BASE}/api/ai/financial-coach/transcribe`,
      audioBlob,
      {
        headers: { 'Content-Type': audioBlob.type || 'audio/webm' },
        timeout: 65000,
      },
    )
    return { ok: true, transcript: data.transcript ?? '' }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) return { ok: false, error: serverMessage }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server and try again.`,
      }
    }
    return { ok: false, error: err.message || 'Could not transcribe your question.' }
  }
}

export async function sendFinancialCoachMessage(payload) {
  try {
    const { data } = await axios.post(
      `${API_BASE}/api/ai/financial-coach/conversation`,
      payload,
      { timeout: 120000 },
    )
    return { ok: true, ...data }
  } catch (err) {
    const serverMessage = err.response?.data?.error
    if (serverMessage) return { ok: false, error: serverMessage }
    if (err.code === 'ERR_NETWORK') {
      return {
        ok: false,
        error: `Could not reach the backend at ${API_BASE}. Start the backend server and try again.`,
      }
    }
    return { ok: false, error: err.message || 'Could not get a response from your coach.' }
  }
}
