export function toISODate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDisplayDate(isoDate) {
  return parseISODate(isoDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function getMonthBounds(year, month) {
  const start = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
  return { start, end, lastDay }
}

export function getPreviousMonth(year, month) {
  if (month === 1) return { year: year - 1, month: 12 }
  return { year, month: month - 1 }
}

export function monthLabel(year, month) {
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })
}

export function shortMonthLabel(month) {
  return new Date(2026, month - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
  })
}

export function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

export function getWeekOfMonth(isoDate) {
  const date = parseISODate(isoDate)
  return Math.ceil(date.getDate() / 7)
}

export function isFutureDate(isoDate) {
  return isoDate > toISODate()
}

export function eachDay(startISO, endISO) {
  const days = []
  const cursor = parseISODate(startISO)
  const end = parseISODate(endISO)
  while (cursor <= end) {
    days.push(toISODate(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}
