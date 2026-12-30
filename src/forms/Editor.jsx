import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Pencil, Trash2, X } from 'lucide-react'
import { saveRecord } from '../redux/store'
import { customerName } from '../services/domain'
import { CustomerFields, CategoryFields, ProductFields } from './CatalogFields'
import { initialValues, validate } from './validation'
import '../styles/forms.css'

export const labels = {
  customers: 'Nuovo cliente',
  categories: 'Nuova categoria',
  products: 'Nuovo prodotto',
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

export default function Editor({ kind, item, remove = false, onClose, onSaved }) {
  const dialog = useRef(null)
  const dispatch = useDispatch()
  const data = useSelector((state) => state.data)
  const saving = useSelector((state) => state.saving || state.status === 'loading')
  const demo = useSelector((state) => state.session?.demo)
  const [values, setValues] = useState(() => initialValues(kind, item))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const missingCategory = kind === 'products' && !remove && !data.categories.length
  const name = kind === 'customers' ? customerName(item || {}) : item?.name
  let title = labels[kind]
  if (item) title = 'Modifica ' + name
  if (remove) title = 'Elimina ' + name

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    return () => modal.close()
  }, [])

  function set(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors({})
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (saving || missingCategory) return
    const change = { key: kind, id: item?.id, remove }
    if (!remove) {
      const result = validate(kind, values, data, item?.id)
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
      await dispatch(saveRecord(change))
      onSaved(remove ? 'Elemento eliminato.' : 'Modifiche salvate.')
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
          {remove && <p>Confermi la cancellazione di <strong>{name}</strong>? Questa operazione è definitiva.</p>}
          {missingCategory && <p>Per inserire un prodotto <Link to="/categorie">crea una categoria</Link>.</p>}
          {!remove && !missingCategory && (
            <fieldset className="form-grid" disabled={saving}>
              {kind === 'customers' && <CustomerFields {...fields} />}
              {kind === 'categories' && <CategoryFields {...fields} />}
              {kind === 'products' && <ProductFields {...fields} categories={data.categories} />}
            </fieldset>
          )}
          {error && <p className="warning" role="alert">{error}</p>}
        </div>
        <div className="actions">
          <button type="button" className="btnw secondary" disabled={saving} onClick={onClose}>Annulla</button>
          {!missingCategory && (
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
