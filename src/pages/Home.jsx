import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Header, Panel, Table } from '../components/UI'
import { isOpen, displayDate, today } from '../services/domain'
import { orderColumns, taskColumns } from './Lists'

export default function Home() {
  const [day, setDay] = useState(today())
  const { orders = [], tasks, customers = [], users } = useSelector((s) => s.data)
  const office = useSelector((s) => s.session.role !== 'OPERATOR')
  const deliveries = orders.filter((o) => o.deliveryDate === day && isOpen(o.status))
  const planned = tasks.filter(
    (t) =>
      t.startDate <= day &&
      (!t.completionDate || t.completionDate >= day) &&
      t.status !== 'ANNULLATA' &&
      (t.completionDate || isOpen(t.status)),
  )
  return (
    <>
      <Header
        title="Agenda di reparto"
        subtitle={displayDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      >
        <input
          aria-label="Giorno"
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value || today())}
        />
        <button className="btnw secondary" onClick={() => setDay(today())}>
          Oggi
        </button>
      </Header>
      <div className="summary">
        <Link to="/lavorazioni">Lavorazioni <strong>{tasks.length}</strong></Link>
        {office && <Link to="/ordini">Ordini <strong>{orders.length}</strong></Link>}
        {office && <Link to="/clienti">Clienti <strong>{customers.length}</strong></Link>}
        {users && <Link to="/utenti">Utenti <strong>{users.length}</strong></Link>}
      </div>
      <div className="stack">
        {office && (
          <Panel title="Consegne aperte" link="/ordini">
            <Table
              columns={orderColumns(true)}
              rows={deliveries}
              message="Nessuna consegna aperta per questo giorno."
            />
          </Panel>
        )}
        <Panel title="Lavorazioni del giorno" link="/lavorazioni">
          <Table
            columns={taskColumns(office)}
            rows={planned}
            message="Nessuna lavorazione per questo giorno."
          />
        </Panel>
      </div>
    </>
  )
}
