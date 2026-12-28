export function formatINR(amount, options = {}) {
  const value = Number(amount) || 0
  const { compact = false, fractionDigits } = options

  if (compact && Math.abs(value) >= 100000) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value)
  }

  const hasPaise = Math.abs(value % 1) > 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: fractionDigits ?? (hasPaise ? 2 : 0),
    maximumFractionDigits: fractionDigits ?? (hasPaise ? 2 : 0),
  }).format(value)
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-IN').format(Number(value) || 0)
}

export function formatPercent(value, digits = 1) {
  return `${value.toFixed(digits)}%`
}

export function formatSignedINR(amount) {
  const value = Number(amount) || 0
  const formatted = formatINR(Math.abs(value))
  if (value > 0) return `+${formatted}`
  if (value < 0) return `−${formatted}`
  return formatted
}
