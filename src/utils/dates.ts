// Date for <input type="date"> in the admin's own time zone (not UTC),
// so "today" is right even just after midnight in Cairo.
export function localDateInput(addDays = 0) {
  const date = new Date()
  date.setDate(date.getDate() + addDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
