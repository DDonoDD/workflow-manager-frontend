export async function request(path, { token, method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = 'Bearer ' + token
  if (body) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch('/api/' + path, {
      method,
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    })
  } catch {
    throw new Error('Server non raggiungibile o tempo scaduto. Verifica Spring Boot e aggiorna i dati.')
  }
  const raw = await response.text()
  let data
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    data = null
  }
  if (response.status === 401 && token) {
    const error = new Error('Sessione scaduta. Accedi di nuovo.')
    error.expired = true
    throw error
  }
  if (response.status === 403 && token) throw new Error('Il tuo ruolo non consente questa operazione.')
  if (!response.ok || (method !== 'DELETE' && !data)) {
    if (path === 'auth/login' && [400, 401, 403].includes(response.status)) {
      throw new Error('Accesso non riuscito. Controlla email e password.')
    }
    throw new Error(
      data?.message ||
        (response.status === 409
          ? 'Il dato è già presente o collegato ad altri elementi.'
          : 'Richiesta non riuscita. Controlla il backend sulla porta 8080.'),
    )
  }
  return data
}

// La richiesta pubblica non passa per il client JWT.
export async function fetchHolidays(year) {
  const response = await fetch('https://nagerholidays.com/api/v4/Holidays/IT/' + year, {
    signal: AbortSignal.timeout(10000),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (response.status === 400) {
    const problem = await response.json().catch(() => null)
    if (problem?.errors?.year) {
      const error = new Error('Festività non disponibili per il ' + year + '. Seleziona un altro anno.')
      error.unsupportedYear = true
      throw error
    }
  }
  if (!response.ok) throw new Error('Calendario non disponibile')
  const rows = await response.json()
  if (!Array.isArray(rows)) throw new Error('Risposta calendario non valida')
  const days = rows.filter((h) => h.nationalHoliday === true)
  for (const day of days) {
    if (typeof day.name !== 'string' || !day.name.trim() ||
        typeof day.date !== 'string' || !day.date.startsWith(year + '-') ||
        !/^\d{4}-\d{2}-\d{2}$/.test(day.date) ||
        !Number.isFinite(Date.parse(day.date)) ||
        new Date(day.date).toISOString().slice(0, 10) !== day.date) {
      throw new Error('Festività non valida')
    }
  }
  return days.sort((a, b) => a.date.localeCompare(b.date))
}
