import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { CalendarDays } from 'lucide-react'
import { fetchHolidays } from '../services/api'
import { Header, Panel } from '../components/UI'
import { displayDate, today } from '../services/domain'

const names = {
  "New Year's Day": 'Capodanno',
  Epiphany: 'Epifania',
  'Easter Sunday': 'Pasqua',
  'Easter Monday': 'Lunedì dell’Angelo',
  'Liberation Day': 'Festa della Liberazione',
  'International Workers Day': 'Festa del Lavoro',
  'Republic Day': 'Festa della Repubblica',
  'Assumption Day': 'Ferragosto',
  "St. Francis of Assisi's Day": 'San Francesco d’Assisi',
  'All Saints Day': 'Ognissanti',
  'Immaculate Conception': 'Immacolata Concezione',
  'Christmas Day': 'Natale',
  "St. Stephen's Day": 'Santo Stefano',
}

export default function Calendar() {
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const orders = useSelector((s) => s.data.orders)
  const [calendar, setCalendar] = useState({ status: 'loading', days: [] })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    // Una risposta lenta non deve sostituire i dati dell'anno successivo.
    let active = true
    async function load() {
      setCalendar({ status: 'loading', days: [] })
      try {
        const days = await fetchHolidays(year)
        if (active) setCalendar({ status: 'ready', year, days })
      } catch (error) {
        if (active) setCalendar({ status: 'error', year, days: [], yearError: error.unsupportedYear && error.message })
      }
    }
    load()
    return () => { active = false }
  }, [year, attempt])

  const currentDate = today()
  const next = calendar.days.find((day) => day.date >= currentDate)
  return (
    <>
      <Header
        title="Calendario"
        subtitle="Festività nazionali italiane per la pianificazione delle consegne."
      >
        <select aria-label="Anno" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {Array.from({ length: 5 }, (_, i) => currentYear - 1 + i).map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </Header>
      {calendar.year === year && next && (
        <div className="next-holiday">
          <CalendarDays size={23} />
          <div>
            <small>{next.date === currentDate ? 'Oggi' : 'Prossima festività del ' + year}</small>
            <strong>{names[next.name] || next.name} · {displayDate(next.date)}</strong>
          </div>
        </div>
      )}
      <Panel
        title={'Festività ' + year}
        action={
          <a className="all" href="https://nagerholidays.com/" target="_blank" rel="noreferrer">
            Nager.Date ↗
          </a>
        }
      >
        {calendar.year === year && calendar.status === 'error' ? (
          <div className="warning m-4" role="alert">
            {calendar.yearError || 'Calendario non disponibile. Controlla la connessione o riprova più tardi.'}
            {!calendar.yearError && <button className="btnw secondary compact" onClick={() => setAttempt(attempt + 1)}>
              Riprova
            </button>}
          </div>
        ) : calendar.status !== 'ready' || calendar.year !== year ? (
          <div className="empty" role="status">
            Caricamento festività…
          </div>
        ) : (
          <div className="holidays">
            {!calendar.days.length && <p className="empty">Nessuna festività nazionale restituita.</p>}
            {calendar.days.map((h) => {
              const count = orders.filter((o) => o.deliveryDate === h.date && o.status !== 'ANNULLATO').length
              return (
                <div key={h.date + h.name} className={h.date < currentDate ? 'past' : ''}>
                  <CalendarDays size={20} />
                  <div>
                    <b>{names[h.name] || h.name}</b>
                    <small>{displayDate(h.date, { weekday: 'long', day: 'numeric', month: 'long' })}</small>
                  </div>
                  {count > 0 && <span className="status amber">Consegne {count}</span>}
                </div>
              )
            })}
          </div>
        )}
      </Panel>
    </>
  )
}
