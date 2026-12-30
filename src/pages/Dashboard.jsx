import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FlaskConical,
  Layers,
} from 'lucide-react'
import { Header, Panel, Table } from '../components/UI'
import { displayDate, isDone, isOpen, orderCustomer, shift, today, readable } from '../services/domain'
import { orderColumns, taskColumns } from './Lists'

function Metric({ icon: Icon, label, value, tone }) {
  return (
    <section className={'panel metric ' + tone}>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
      <span>
        <Icon size={21} />
      </span>
    </section>
  )
}

function Volume({ rows, field, title }) {
  const [period, setPeriod] = useState(7)
  const days = Array.from({ length: period }, (_, i) => {
    const date = shift(today(), 1 + i - period)
    return { date, value: rows.filter((r) => r[field] === date).length }
  })
  const step = Math.max(1, Math.ceil(Math.max(...days.map((d) => d.value)) / 4))
  const total = days.reduce((sum, d) => sum + d.value, 0)
  return (
    <Panel
      title={title}
      className="volume"
      action={
        <select aria-label="Periodo" value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
          <option value="7">Ultimi 7 giorni</option>
          <option value="14">Ultimi 14 giorni</option>
        </select>
      }
    >
      <div className="volume-total">
        <b>{total}</b> nel periodo
      </div>
      <div className="plot" role="group" aria-label={title}>
        {[4, 3, 2, 1, 0].map((n) => (
          <div key={n} className="axis" style={{ bottom: n * 25 + '%' }}>
            <span>{step * n}</span>
          </div>
        ))}
        {days.map(({ value, date }) => (
          <div key={date} className="bar-col" tabIndex="0" aria-label={displayDate(date) + ', ' + value}>
            <div className="bar" style={{ height: (value / step) * 25 + '%' }}>
              <b>{value}</b>
            </div>
            <span>{period === 7 ? displayDate(date, { weekday: 'short' }) : date.slice(-2)}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

function Deadlines({ orders }) {
  return (
    <Panel
      title="Prossime consegne"
      action={
        <Link className="all" to="/">
          Agenda <ArrowUpRight size={16} />
        </Link>
      }
      className="due"
    >
      {!orders.length && <div className="empty">Nessuna consegna prevista.</div>}
      {orders.slice(0, 4).map((o) => (
        <Link className="deadline" to={'/ordini/' + o.id} key={o.id}>
          <span className="day">
            {o.deliveryDate.slice(-2)}
            <small>{displayDate(o.deliveryDate, { month: 'short' })}</small>
          </span>
          <span>
            <b>{orderCustomer(o)}</b>
            <small>{o.orderNumber}</small>
          </span>
          <ArrowUpRight size={17} />
        </Link>
      ))}
    </Panel>
  )
}

export default function Dashboard() {
  const { orders, tasks } = useSelector((s) => s.data)
  const operator = useSelector((s) => s.session.role === 'OPERATOR')
  const rows = operator ? tasks : orders
  const byRecent = [...rows].sort((a, b) => b.id - a.id)
  const open = rows.filter((r) => isOpen(r.status))
  const deadlines = open
    .filter((o) => o.deliveryDate)
    .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))
  const active = rows.filter((r) => r.status === 'IN_LAVORAZIONE').length
  const done = rows.filter((r) => isDone(r.status)).length
  const overdue = deadlines.filter((o) => o.deliveryDate < today()).length
  const next = deadlines.filter((o) => o.deliveryDate >= today())
  const date = displayDate(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <>
      <Header title={operator ? 'Reparto' : 'Dashboard'} subtitle={readable(date)}>
        {!operator && (
          <Link className="btnw secondary" to="/calendario">
            <CalendarClock size={17} /> Calendario festività
          </Link>
        )}
      </Header>
      <div className="stats">
        <Metric
          icon={operator ? Layers : ClipboardList}
          label={operator ? 'Lavorazioni totali' : 'Ordini totali'}
          value={rows.length}
          tone="primary"
        />
        <Metric icon={FlaskConical} label="In lavorazione" value={active} tone="blue" />
        {operator ? (
          <Metric
            icon={Clock3}
            label="Da avviare"
            value={open.filter((t) => t.status === 'DA_AVVIARE').length}
            tone="amber"
          />
        ) : (
          <Metric
            icon={CalendarClock}
            label="In scadenza · 7 gg"
            value={next.filter((o) => o.deliveryDate < shift(today(), 7)).length}
            tone="amber"
          />
        )}
        <Metric
          icon={CheckCircle2}
          label={operator ? 'Completate' : 'Completati'}
          value={done}
          tone="green"
        />
      </div>
      <div className="stack">
        {operator ? (
          <>
            <Panel
              title="Lavorazioni aperte"
              action={
                <Link className="all" to="/lavorazioni">
                  Vedi tutte <ArrowUpRight size={16} />
                </Link>
              }
            >
              <Table
                columns={taskColumns(false)}
                rows={open
                  .slice()
                  .sort((a, b) => b.id - a.id)
                  .slice(0, 6)}
                message="Nessuna lavorazione aperta."
              />
            </Panel>
            <Volume
              title="Lavorazioni avviate"
              rows={tasks.filter((t) => t.status !== 'DA_AVVIARE')}
              field="startDate"
            />
          </>
        ) : (
          <>
            {overdue > 0 && (
              <Link className="late" to={'/ordini?f=In+ritardo'}>
                <Clock3 size={17} />
                {overdue === 1
                  ? '1 ordine oltre la data di consegna'
                  : overdue + ' ordini oltre la data di consegna'}{' '}
                <ArrowUpRight size={16} />
              </Link>
            )}
            <div className="graphs">
              <Volume rows={orders} title="Ordini ricevuti" field="orderDate" />
              <Deadlines orders={next} />
            </div>
            <Panel title="Ordini recenti" link="/ordini">
              <Table
                columns={orderColumns(true)}
                rows={byRecent.slice(0, 5)}
                message="Nessun ordine registrato."
              />
            </Panel>
          </>
        )}
      </div>
    </>
  )
}
