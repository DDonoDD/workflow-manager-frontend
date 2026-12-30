import { useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Header, Panel, Status, Table } from '../components/UI'
import { money, displayDate, orderCustomer } from '../services/domain'
import { taskColumns } from './Lists'

export default function OrderDetail() {
  const { id } = useParams()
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
  const details = [
    ['Cliente', orderCustomer(order)],
    ['Data ordine', displayDate(order.orderDate)],
    ['Consegna', displayDate(order.deliveryDate)],
    ['Giorni lavorativi', order.workingDays],
    ['Totale prodotti', money(order.totalAmount)],
  ]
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
  ]
  return (
    <>
      {back}
      <Header title={order.orderNumber} subtitle={'ID ordine ' + order.id}>
        <Status value={order.status} />
      </Header>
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
        <Panel title="Prodotti">
          <Table
            columns={columns}
            rows={lines.filter(belongs)}
            message="Nessun prodotto associato."
          />
        </Panel>
        <Panel title="Lavorazioni">
          <Table
            columns={taskColumns(true, order.id)}
            rows={tasks.filter(belongs)}
            message="Nessuna lavorazione associata."
          />
        </Panel>
      </div>
    </>
  )
}
