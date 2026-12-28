export const CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Entertainment',
  'Healthcare',
  'Education',
  'Other',
]

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Other']

export const CATEGORY_COLORS = {
  Food: '#0f766e',
  Travel: '#0284c7',
  Shopping: '#7c3aed',
  Bills: '#d97706',
  Entertainment: '#db2777',
  Healthcare: '#dc2626',
  Education: '#4f46e5',
  Other: '#64748b',
}

export const DEFAULT_BUDGETS = {
  Food: 8000,
  Travel: 3000,
  Shopping: 4000,
  Bills: 9000,
  Entertainment: 2500,
  Healthcare: 1500,
  Education: 2000,
  Other: 1000,
}

export const SMALL_PURCHASE_LIMIT = 100

export const DEFAULT_BUDGET_SETTINGS = {
  monthlyLimit: null,
  savingsGoal: 0,
  monthlyIncome: 0,
}

export const EMERGENCY_COVERAGE_OPTIONS = [3, 6, 9]

export const ESSENTIAL_CATEGORIES = ['Food', 'Bills', 'Healthcare', 'Travel', 'Education']

// Language codes match Sarvam Translate (/translate) — note Odia is `od-IN` here.
export const UI_LANGUAGES = [
  { code: 'en-IN', label: 'English', nativeLabel: 'English' },
  { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'kn-IN', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'ml-IN', label: 'Malayalam', nativeLabel: 'മലയാളം' },
  { code: 'mr-IN', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'bn-IN', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'gu-IN', label: 'Gujarati', nativeLabel: 'ગુજરાતી' },
  { code: 'pa-IN', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ' },
  { code: 'od-IN', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ' },
]

export const STORAGE_KEYS = {
  transactions: 'paisapal.transactions',
  budgets: 'paisapal.budgets',
  budgetSettings: 'paisapal.budgetSettings',
  emergencyFund: 'paisapal.emergencyFund',
  savingsGoals: 'paisapal.savingsGoals',
  language: 'paisapal.language',
  translationCachePrefix: 'paisapal.translations.v1.',
}
