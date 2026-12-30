import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import { isDone, readable } from '../services/domain'

export function Header({ title, subtitle, children }) {
  return (
    <header className="page-title">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="d-flex gap-2 flex-wrap align-items-center">{children}</div>
    </header>
  )
}

export function Panel({ title, link, action, children, className = '' }) {
  return (
    <section className={'panel ' + className}>
      {title && (
        <div className="panel-head">
          <h2>{title}</h2>
          {link && (
            <Link className="all" to={link}>
              Vedi tutti <ArrowRight size={16} />
            </Link>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Status({ value }) {
  let tone = 'gray'
  if (isDone(value) || value === 'ATTIVO') tone = 'green'
  if (value === 'IN_LAVORAZIONE') tone = 'blue'
  if (value === 'DA_AVVIARE') tone = 'amber'
  return <span className={'status ' + tone}>{readable(value)}</span>
}

export function Table({ columns, rows, message = 'Nessun elemento da mostrare.' }) {
  if (!rows.length)
    return (
      <div className="empty">
        <Inbox />
        {message}
      </div>
    )
  return (
    <div className="table-box">
      <table>
        <thead>
          <tr>
            {columns.map(([label], i) => (
              <th key={i} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => (
            <tr key={item.id}>
              {columns.map(([, render], i) => (
                <td key={i}>{render(item) ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Pagination({ current, pages, total, onChange }) {
  return (
    <div className="pagination-bar">
      <span>
        {total} {total === 1 ? 'risultato' : 'risultati'}
      </span>
      <div>
        <button
          className="icon"
          aria-label="Pagina precedente"
          disabled={current === 1}
          onClick={() => onChange(current - 1)}
        >
          <ChevronLeft />
        </button>
        {current} / {pages}
        <button
          className="icon"
          aria-label="Pagina successiva"
          disabled={current === pages}
          onClick={() => onChange(current + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
