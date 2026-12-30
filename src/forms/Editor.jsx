import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Pencil, Trash2, X } from 'lucide-react'
import { saveRecord } from '../redux/store'
import { customerName } from '../services/domain'
import { CustomerFields, CategoryFields, ProductFields } from './CatalogFields'
import { initialValues, validate } from './validation'
import { OrderFields, LineFields, TaskFields } from './ProductionFields'
import { productionValues, validateOrder, validateLine, validateTask } from './production'
import '../styles/forms.css'

export const labels = {
  customers: 'Nuovo cliente',
  categories: 'Nuova categoria',
  products: 'Nuovo prodotto',
  orders: 'Nuovo ordine',
  lines: 'Aggiungi prodotto',
  tasks: 'Nuova lavorazione',
}

export function RowActions({ item, onOpen }) {
  return (
    <div className="row-actions">
      <button className="icon" aria-label="Modifica" title="Modifica"
        onClick={() => onOpen({ item })}>
        <Pencil />
      </button>
      <button className="icon red" aria-label="Elimina" title="Elimina"
        onClick={() => onOpen({ item, remove: true })}>
        <Trash2 />
      </button>
    </div>
  )
}

function blockedReason(kind, item, remove, data) {
  if (remove) {
    if (kind === 'orders' && [...data.lines, ...data.tasks].some((row) => row.workOrderId === item.id)) {
      return <span>Ordine in uso. Verifica prima le righe e le lavorazioni nel <Link to={'/ordini/' + item.id}>dettaglio ordine</Link>.</span>
    }
    return null
  }
  if (kind === 'products' && !data.categories.length) return <Link to="/categorie">Crea prima una categoria.</Link>
  if (kind === 'orders' && !data.customers.length) return <Link to="/clienti">Crea prima un cliente.</Link>
  if (kind === 'lines' && !data.products.some((p) => p.active)) return <Link to="/prodotti">Attiva o crea un prodotto.</Link>
  if (kind === 'tasks' && data.orders?.length === 0) return <Link to="/ordini">Crea prima un ordine.</Link>
  if (kind === 'tasks' && item && !['PLATING', 'QUALITY_CONTROL'].includes(item.workItemType)) {
    return 'Questo tipo di lavorazione non è modificabile.'
  }
  return null
}

function recordName(kind, item) {
  if (!item) return ''
  if (kind === 'customers') return customerName(item)
  if (kind === 'orders') return item.orderNumber
  if (kind === 'lines') return item.productName + ' · ' + item.quantity + ' pz'
  if (kind === 'tasks') return item.description
  return item.name
}

const productionChecks = { orders: validateOrder, lines: validateLine, tasks: validateTask }

export default function Editor({ kind, item, orderId, remove = false, onClose, onSaved }) {
  const dialog = useRef(null)
  const dispatch = useDispatch()
  const data = useSelector((state) => state.data)
  const saving = useSelector((state) => state.saving || state.status === 'loading')
  const demo = useSelector((state) => state.session?.demo)
  const check = productionChecks[kind]
  const [values, setValues] = useState(() =>
    check ? productionValues(kind, item, orderId) : initialValues(kind, item)
  )
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const blocked = blockedReason(kind, item, remove, data)
  const name = recordName(kind, item)
  let title = labels[kind]
  if (item) title = 'Modifica ' + name
  if (remove) title = 'Elimina ' + name

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    return () => modal.close()
  }, [])

  function set(field, value) {
    setValues((current) => {
      const next = { ...current, [field]: value }
      if (kind === 'tasks' && field === 'status' && value !== 'COMPLETATA') next.completionDate = ''
      return next
    })
    setErrors({})
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (saving || blocked) return
    const change = { key: kind, id: item?.id, remove }
    if (!remove) {
      if (kind === 'tasks') change.type = values.workItemType
      const result = check ? check(values, data, item?.id) : validate(kind, values, data, item?.id)
      const firstError = Object.keys(result.errors)[0]
      if (firstError) {
        setErrors(result.errors)
        event.currentTarget.elements.namedItem(firstError)?.focus()
        return
      }
      change.body = result.body
    }
    setError('')
    try {
      const record = await dispatch(saveRecord(change))
      onSaved(remove ? 'Elemento eliminato.' : 'Modifiche salvate.', record)
    } catch (reason) {
      setError(reason.message)
    }
  }

  const fields = { values, errors, set }
  return (
    <dialog className="record-editor" ref={dialog} aria-labelledby="editor-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}>
      <form onSubmit={submit} noValidate>
        <div className="panel-head">
          <h2 id="editor-title" className="text-break">{title}</h2>
          <button type="button" className="icon" aria-label="Chiudi" onClick={onClose} disabled={saving}>
            <X />
          </button>
        </div>
        <div className="form-content">
          {demo && <p className="caption mb-3">Modalità demo · Dati locali</p>}
          {remove && !blocked && <p>Confermi la cancellazione di <strong>{name}</strong>? Questa operazione è definitiva.</p>}
          {blocked && <p>{blocked}</p>}
          {!remove && !blocked && (
            <fieldset className="form-grid" disabled={saving}>
              {kind === 'customers' && <CustomerFields {...fields} />}
              {kind === 'categories' && <CategoryFields {...fields} />}
              {kind === 'products' && <ProductFields {...fields} categories={data.categories} />}
              {kind === 'orders' && <OrderFields {...fields} customers={data.customers} demo={demo} />}
              {kind === 'lines' && <LineFields {...fields} products={data.products} item={item} />}
              {kind === 'tasks' && <TaskFields {...fields} orders={data.orders} orderId={orderId} editing={Boolean(item)} />}
            </fieldset>
          )}
          {error && <p className="warning" role="alert">{error}</p>}
        </div>
        <div className="actions">
          <button type="button" className="btnw secondary" disabled={saving} onClick={onClose}>Annulla</button>
          {!blocked && (
            <button type="submit" className={remove ? 'btnw danger' : 'btnw'} disabled={saving}>
              {saving && 'Attendi…'}
              {!saving && (remove ? 'Elimina' : 'Salva')}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
