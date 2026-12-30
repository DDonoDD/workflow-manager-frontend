export const roles = { ADMIN: 'Amministratore', MANAGER: 'Manager', OPERATOR: 'Operatore' }
export const orderStates = ['DA_AVVIARE', 'IN_LAVORAZIONE', 'COMPLETATO', 'CONSEGNATO', 'ANNULLATO']
export const taskStates = ['DA_AVVIARE', 'IN_LAVORAZIONE', 'COMPLETATA', 'ANNULLATA']

export const isDone = (status) => ['COMPLETATO', 'COMPLETATA', 'CONSEGNATO'].includes(status)
export const isOpen = (status) => !isDone(status) && !['ANNULLATO', 'ANNULLATA'].includes(status)
export const readable = (s) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase().replaceAll('_', ' ') : '—')
export function customerName(c) {
  const name = c.companyName?.trim() || [c.firstName, c.lastName].filter(Boolean).join(' ').trim()
  if (name) return name
  if (c.id == null) return 'Cliente non disponibile'
  return 'Cliente senza nome · ID ' + c.id
}
export const orderCustomer = (o) =>
  customerName({ id: o.customerId, companyName: o.customerCompanyName, firstName: o.customerFirstName, lastName: o.customerLastName })
export const money = (n) => Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })
export const iso = (date) => date.toLocaleDateString('sv-SE')
export const today = () => iso(new Date())
export const displayDate = (s, options = { day: '2-digit', month: 'short', year: 'numeric' }) =>
  s ? new Date(s + 'T12:00:00').toLocaleDateString('it-IT', options) : '—'

export function shift(date, days) {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return iso(d)
}

export function delivery(start, days, holidays = []) {
  let day = start
  let remaining = days
  while (remaining > 0) {
    day = shift(day, 1)
    const weekday = new Date(day + 'T12:00:00').getDay()
    if (weekday !== 0 && weekday !== 6 && !holidays.includes(day)) remaining--
  }
  return day
}

export const paths = {
  customers: 'customers',
  orders: 'work-orders',
  tasks: 'work-items',
  categories: 'categories',
  products: 'products',
  lines: 'order-items',
  users: 'users',
}

export function resourcesFor(role) {
  if (role === 'OPERATOR') return ['tasks']
  if (role === 'ADMIN') return Object.keys(paths)
  if (role === 'MANAGER') return Object.keys(paths).filter((k) => k !== 'users')
  return []
}

export function resourcePath(key, id, type) {
  let path = paths[key] + (id ? '/' + id : '')
  if (key === 'tasks' && type) path += type === 'PLATING' ? '/plating' : '/quality-control'
  return path
}

export function listPage(items, page, size = 8) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, page), pages)
  return { pages, current, rows: items.slice((current - 1) * size, current * size) }
}

export function platingDetails(task) {
  const details = []
  if (task.metalType?.trim()) details.push(readable(task.metalType))
  if (task.thickness != null && task.thickness !== '') {
    details.push(String(task.thickness).replace('.', ',') + ' µm')
  }
  return details.join(' · ') || 'Dati non disponibili'
}
