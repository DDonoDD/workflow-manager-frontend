import { checks, metals, optionsFor, other, results, treatments } from './taskOptions'
import Field from './Field'
import { customerName, orderStates, taskStates, money, readable } from '../services/domain'
import { lineEstimate } from './production'

export function OrderFields({ customers, demo, ...fields }) {
  return (
    <>
      <Field {...fields} name="orderNumber" label="Numero ordine" placeholder="WO-2026-001" required />
      <Field {...fields} name="customerId" label="Cliente" required
        options={customers.map((c) => [c.id, customerName(c)])} />
      <Field {...fields} name="orderDate" label="Data ordine" type="date"
        min="2020-01-01" max="2100-12-31" required />
      <Field {...fields} name="workingDays" label="Giorni lavorativi" inputMode="numeric" required />
      <Field {...fields} name="status" label="Stato" wide required
        options={orderStates.map((s) => [s, readable(s)])} />
      <p className="hint span2">
        {demo ? 'La demo esclude i fine settimana e le festività nazionali del 2026–2028.'
          : 'Spring calcola la consegna escludendo fine settimana e festività nazionali.'}
        {' '}Aggiungi i prodotti nel dettaglio ordine.
      </p>
    </>
  )
}

export function LineFields({ products, item, ...fields }) {
  const { values } = fields
  const active = products.filter((p) => p.active)
  const product = active.find((p) => p.id === Number(values.productId))
  const subtotal = lineEstimate(product, values.quantity)
  return (
    <>
      <Field {...fields} name="productId" label="Prodotto" wide required
        options={active.map((p) => [p.id, p.sku + ' · ' + p.name])} />
      <Field {...fields} name="quantity" label="Quantità" inputMode="numeric" required />
      {product && (
        <div className="line-preview" aria-live="polite">
          <small>{money(product.price)} al pezzo</small>
          <strong>{subtotal === null ? '—' : money(subtotal)}</strong>
        </div>
      )}
      {item && <p className="hint span2">
        Prezzo precedente {money(item.unitPrice)}. Il salvataggio applica il prezzo attuale del prodotto.
      </p>}
    </>
  )
}

export function TaskFields({ orders, editing, orderId, ...fields }) {
  const { values, set } = fields
  const plating = values.workItemType === 'PLATING'
  const done = values.status === 'COMPLETATA'
  const options = plating ? treatments : checks
  return (
    <>
      {editing ? (
        <p className="caption span2">{plating ? 'Galvanica' : 'Controllo qualità'}</p>
      ) : (
        <div className="task-choice span2" role="group" aria-label="Tipo di lavorazione">
          <button type="button" aria-pressed={plating} onClick={() => set('workItemType', 'PLATING')}>
            Galvanica
          </button>
          <button type="button" aria-pressed={!plating} onClick={() => set('workItemType', 'QUALITY_CONTROL')}>
            Controllo qualità
          </button>
        </div>
      )}
      {orders ? (
        <Field {...fields} name="workOrderId" label="Ordine" disabled={Boolean(orderId)} required
          options={orders.map((order) => [order.id, order.orderNumber])} />
      ) : (
        <Field {...fields} name="workOrderId" label="ID ordine" inputMode="numeric" readOnly={editing} required />
      )}
      <Field {...fields} name="status" label="Stato" required
        options={taskStates.map((s) => [s, readable(s)])} />
      <Field {...fields} name="description" label="Descrizione" wide required />
      <Field {...fields} name="treatmentType" label={plating ? 'Trattamento' : 'Tipo di controllo'}
        options={[...optionsFor(options, values.treatmentType), other]} required />
      {plating && <Field {...fields} name="metalType" label="Metallo" options={[...optionsFor(metals, values.metalType), other]} required />}
      {values.treatmentType === other[0] && (
        <Field {...fields} name="customTreatment" label={plating ? 'Specifica trattamento' : 'Specifica controllo'} wide required />
      )}
      {plating && values.metalType === other[0] && (
        <Field {...fields} name="customMetal" label="Specifica metallo" wide required />
      )}
      {plating && <Field {...fields} name="thickness" label="Spessore (µm)" inputMode="decimal" placeholder="0,30" required />}
      <Field {...fields} name="cost" label="Costo (€)" inputMode="decimal" placeholder="0,00" required />
      <Field {...fields} name="startDate" type="date" label="Data inizio" required />
      <Field {...fields} name="completionDate" type="date" label="Data fine"
        min={values.startDate} required={done} disabled={!done} />
      {!done && <p className="hint span2">La data di fine si inserisce solo nello stato “Completata”.</p>}
      {!plating && (
        <>
          <Field {...fields} name="inspectorName" label="Ispettore" required />
          <Field {...fields} name="inspectionResult" label="Esito" options={optionsFor(results, values.inspectionResult)} required />
          <Field {...fields} name="notes" label="Note" wide />
        </>
      )}
    </>
  )
}
