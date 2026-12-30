import { useEffect, useState } from 'react'
import { platingDetails } from '../services/domain'
import { checks, optionLabel, treatments } from '../forms/taskOptions'
import Editor, { labels, RowActions } from '../forms/Editor'
import { useSelector } from 'react-redux'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, Search } from 'lucide-react'
import { Header, Panel, Pagination, Status, Table } from '../components/UI'
import {
  customerName,
  displayDate,
  listPage,
  money,
  orderCustomer,
  readable,
  today,
  isOpen,
  roles,
} from '../services/domain'

export const titles = {
  orders: 'Ordini',
  customers: 'Clienti',
  products: 'Prodotti',
  categories: 'Categorie',
  tasks: 'Lavorazioni',
  users: 'Utenti',
}
const descriptions = {
  orders: 'Apri una commessa per consultare articoli, costi e lavorazioni.',
  customers: 'Anagrafiche di aziende e clienti privati.',
  products: 'Catalogo articoli, prezzi e giacenze.',
  categories: 'Organizza il catalogo prodotti.',
  tasks: 'Trattamenti galvanici e controlli qualità.',
  users: 'Account e ruoli abilitati nel gestionale.',
}

export function orderColumns(compact = false) {
  return [
    [
      'Ordine',
      (o) => (
        <Link className="code" to={'/ordini/' + o.id}>
          {o.orderNumber}
        </Link>
      ),
    ],
    ['Cliente', orderCustomer],
    ...(compact ? [] : [['Data ordine', (o) => displayDate(o.orderDate)]]),
    ['Consegna', (o) => displayDate(o.deliveryDate)],
    ['Stato', (o) => <Status value={o.status} />],
    ['Totale', (o) => <strong>{money(o.totalAmount)}</strong>],
    [
      '',
      (o) => (
        <Link className="icon" aria-label={'Apri ' + o.orderNumber} to={'/ordini/' + o.id}>
          <ChevronRight />
        </Link>
      ),
    ],
  ]
}

export function taskColumns(office, orderId) {
  return [
    [
      'Lavorazione',
      (t) => (
        <>
          <b>{t.description}</b>
          <small>{optionLabel(t.workItemType === 'PLATING' ? treatments : checks, t.treatmentType)}</small>
        </>
      ),
    ],
    ...(orderId
      ? []
      : [
          [
            'Ordine',
            (t) =>
              office ? (
                <Link to={'/ordini/' + t.workOrderId}>{t.orderNumber}</Link>
              ) : (
                <>
                  {t.orderNumber}
                  <small>ID {t.workOrderId}</small>
                </>
              ),
          ],
        ]),
    [
      'Dettagli',
      (t) =>
        t.workItemType === 'QUALITY_CONTROL' ? (
          <>
            {t.inspectionResult}
            <small>{t.inspectorName}</small>
          </>
        ) : (
          platingDetails(t)
        ),
    ],
    ['Date', (t) => (
      <>
        {displayDate(t.startDate)}
        {t.status === 'COMPLETATA' && <small>Fine {displayDate(t.completionDate)}</small>}
      </>
    )],
    ['Stato', (t) => <Status value={t.status} />],
    ['Costo', (t) => money(t.cost)],
  ]
}

function columnsFor(kind, office) {
  const columns = {
    customers: [
      [
        'Cliente',
        (c) => (
          <>
            <b>{customerName(c)}</b>
            <small>{c.vatNumber}</small>
          </>
        ),
      ],
      ['Email', (c) => c.email],
      ['Telefono', (c) => c.phone],
      ['Città', (c) => c.city],
    ],
    products: [
      [
        'Prodotto',
        (p) => (
          <>
            <b>{p.name}</b>
            <small>{p.sku}</small>
          </>
        ),
      ],
      ['Categoria', (p) => p.categoryName],
      ['Prezzo', (p) => money(p.price)],
      ['Giacenza', (p) => p.stockQuantity + ' pz'],
      ['Stato', (p) => <Status value={p.active ? 'ATTIVO' : 'INATTIVO'} />],
    ],
    categories: [
      ['Categoria', (c) => <b>{c.name}</b>],
      ['Descrizione', (c) => c.description || '—'],
    ],
    users: [
      [
        'Nome',
        (u) => (
          <b>
            {u.firstName} {u.lastName}
          </b>
        ),
      ],
      ['Email', (u) => u.email],
      ['Ruolo', (u) => roles[u.role]],
    ],
  }
  if (kind === 'orders') return orderColumns()
  if (kind === 'tasks') return taskColumns(office)
  return columns[kind]
}

export default function Lists({ kind }) {
  const [editor, setEditor] = useState(null)
  const [message, setMessage] = useState('')
  const rows = useSelector((s) => s.data[kind])
  const office = useSelector((s) => s.session.role !== 'OPERATOR')
  const [params, setParams] = useSearchParams()
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(timer)
  }, [message])

  const navigate = useNavigate()

  function saved(text, record) {
    if (kind === 'orders' && !editor.item && record?.id) {
      navigate('/ordini/' + record.id)
      return
    }
    if (!editor.item) setParams({}, { replace: true })
    setEditor(null)
    setMessage(text)
  }

  const columns = columnsFor(kind, office)
  if (labels[kind]) {
    columns.push(['Azioni', (item) => <RowActions item={item} onOpen={setEditor} />])
  }

  const page = Math.max(1, parseInt(params.get('pagina'), 10) || 1)
  const search = params.get('q') || ''
  const filter = params.get('f') || ''
  function update(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'pagina') next.delete('pagina')
    setParams(next, { replace: true })
  }
  const filterBy = {
    customers: (c) => c.city,
    products: (p) => p.categoryName,
    users: (u) => roles[u.role],
    orders: (o) => readable(o.status),
    tasks: (t) => readable(t.status),
  }[kind]
  const options = filterBy ? [...new Set(rows.map(filterBy).filter(Boolean))].sort() : []
  if (kind === 'orders') options.push('In ritardo')
  // Il filtro nell'URL resta visibile anche se l'ultima riga corrispondente cambia.
  if (filter && !options.includes(filter)) options.push(filter)
  const filtered = rows
    .filter((row) => {
      const fields = Object.values(row)
      if (kind === 'users') fields.push(roles[row.role])
      const text = fields
        .filter((v) => v != null)
        .join(' ')
        .toLowerCase()
        .replaceAll('_', ' ')
      let match = !filterBy || !filter || filterBy(row) === filter
      if (kind === 'orders' && filter === 'In ritardo') {
        match = isOpen(row.status) && row.deliveryDate && row.deliveryDate < today()
      }
      return match && text.includes(search.trim().toLowerCase())
    })
    .sort((a, b) => b.id - a.id)
  const result = listPage(filtered, page)
  return (
    <>
      <Header title={titles[kind]} subtitle={descriptions[kind]}>
        {labels[kind] && <button className="btnw" onClick={() => setEditor({})}>+ {labels[kind]}</button>}
      </Header>
      {message && <p className="saved-message" role="status">{message}</p>}
      {editor && (
        <Editor kind={kind} {...editor} onClose={() => setEditor(null)} onSaved={saved} />
      )}
      <Panel>
        <div className="tools">
          <div className="search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Cerca"
              placeholder={'Cerca ' + titles[kind].toLowerCase() + '…'}
              value={search}
              onChange={(e) => update('q', e.target.value)}
            />
          </div>
          {filterBy && (
            <select aria-label="Filtra" value={filter} onChange={(e) => update('f', e.target.value)}>
              <option value="">
                {{ customers: 'Tutte le città', products: 'Tutte le categorie', users: 'Tutti i ruoli' }[
                  kind
                ] || 'Tutti gli stati'}
              </option>
              {options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          )}
          {(filter || search) && (
            <button
              className="plain"
              onClick={() => {
                setParams({})
              }}
            >
              Azzera filtri
            </button>
          )}
        </div>
        <Table
          columns={columns}
          rows={result.rows}
          message={filter || search ? 'Nessun risultato. Modifica i filtri.' : 'Nessun elemento presente.'}
        />
        <Pagination {...result} total={filtered.length} onChange={(number) => update('pagina', number)} />
      </Panel>
    </>
  )
}
