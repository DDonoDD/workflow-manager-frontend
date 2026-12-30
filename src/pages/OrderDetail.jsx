import { useEffect, useState } from 'react'
import Editor, { RowActions } from '../forms/Editor'
import { useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Header, Panel, Status, Table } from '../components/UI'
import { money, displayDate, orderCustomer } from '../services/domain'
import { taskColumns } from './Lists'

export default function OrderDetail() {
  const { id } = useParams()
  const [editor, setEditor] = useState(null)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(timer)
  }, [message])

  function saved(text) {
    setEditor(null)
    setMessage(text)
  }

  const { orders, lines, tasks } = useSelector((s) => s.data)
  const order = orders.find((item) => String(item.id) === id)
  const back = (
    <Link to="/ordini" className="back">
      <ArrowLeft size={16} /> Ordini
    </Link>
  )
  if (!order)
    return (
      <>
        {back}
        <Header title="Ordine non trovato" />
      </>
    )
  const belongs = (row) => row.workOrderId === order.id
  const orderLines = lines.filter(belongs)
  const totalCents = orderLines.reduce((sum, line) => sum + Math.round(line.subtotal * 100), 0)
  const differentTotal = totalCents !== Math.round(order.totalAmount * 100)
  const details = [
    ['Cliente', orderCustomer(order)],
    ['Data ordine', displayDate(order.orderDate)],
    ['Consegna', displayDate(order.deliveryDate)],
    ['Giorni lavorativi', order.workingDays],
    ['Totale prodotti', money(order.totalAmount)],
  ]
  const taskFields = taskColumns(true, order.id)
  taskFields.push(['Azioni', (item) => (
    <RowActions item={item} onOpen={(action) => setEditor({ kind: 'tasks', ...action })} />
  )])
  const columns = [
    [
      'Articolo',
      (r) => (
        <>
          <b>{r.productName}</b>
          <small>{r.productSku}</small>
        </>
      ),
    ],
    ['Quantità', (r) => r.quantity],
    ['Prezzo unitario', (r) => money(r.unitPrice)],
    ['Subtotale', (r) => <b>{money(r.subtotal)}</b>],
    ['Azioni', (item) => (
      <RowActions item={item} onOpen={(action) => setEditor({ kind: 'lines', ...action })} />
    )],
  ]
  return (
    <>
      {back}
      <Header title={order.orderNumber} subtitle={'ID ordine ' + order.id}>
        <Status value={order.status} />
        <button className="btnw secondary compact" onClick={() => setEditor({ kind: 'orders', item: order })}>
          Modifica ordine
        </button>
      </Header>
      {message && <p className="saved-message" role="status">{message}</p>}
      {editor && <Editor {...editor} orderId={order.id} onClose={() => setEditor(null)} onSaved={saved} />}
      <div className="stack">
        <Panel>
          <dl className="details">
            {details.map(([title, value]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        {differentTotal && (
          <p role="status" className="warning">
            Totale da verificare. Le righe prodotto sommano {money(totalCents / 100)},
            mentre il totale registrato è {money(order.totalAmount)}.
          </p>
        )}
        <Panel title="Prodotti" action={
          <button className="btnw compact" onClick={() => setEditor({ kind: 'lines' })}>+ Aggiungi prodotto</button>
        }>
          <Table
            columns={columns}
            rows={orderLines}
            message="Nessun prodotto associato."
          />
        </Panel>
        <Panel title="Lavorazioni" action={
          <button className="btnw compact" onClick={() => setEditor({ kind: 'tasks' })}>+ Nuova lavorazione</button>
        }>
          <Table
            columns={taskFields}
            rows={tasks.filter(belongs)}
            message="Nessuna lavorazione associata."
          />
        </Panel>
      </div>
    </>
  )
}
