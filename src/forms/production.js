import { today, orderStates, taskStates } from '../services/domain.js'
import { other, prepareTask } from './taskOptions.js'
import { parseMoney } from './validation.js'

export function productionValues(kind, item, orderId) {
  const values = {
    orders: { orderNumber: '', customerId: '', orderDate: today(), workingDays: 5, status: 'DA_AVVIARE' },
    lines: { workOrderId: orderId, productId: '', quantity: 1 },
    tasks: {
      workItemType: 'PLATING', workOrderId: orderId || '', status: 'IN_LAVORAZIONE',
      description: '', treatmentType: '', startDate: today(), completionDate: '', cost: '',
      metalType: '', thickness: '', inspectorName: '', inspectionResult: '', notes: '',
    },
  }[kind]
  for (const field in values) {
    values[field] = item?.[field] ?? values[field]
  }
  if (kind === 'tasks') {
    if (values.status !== 'COMPLETATA') values.completionDate = ''
    return prepareTask(values)
  }
  return values
}

function positiveInteger(value, max = 2147483647) {
  return /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= max
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function validateOrder(values, data, id) {
  const errors = {}
  const body = {
    orderNumber: values.orderNumber.trim(),
    customerId: Number(values.customerId),
    orderDate: values.orderDate,
    workingDays: Number(values.workingDays),
    status: values.status,
  }
  if (!body.orderNumber) errors.orderNumber = 'Inserisci il numero ordine.'
  else if (data.orders.some((o) => o.id !== id && o.orderNumber?.trim().toLowerCase() === body.orderNumber.toLowerCase())) {
    errors.orderNumber = 'Numero ordine già presente.'
  }
  if (!data.customers.some((c) => c.id === body.customerId)) errors.customerId = 'Seleziona un cliente.'
  if (!validDate(body.orderDate) || body.orderDate < '2020-01-01' || body.orderDate > '2100-12-31') {
    errors.orderDate = 'Inserisci una data dal 2020 al 2100.'
  }
  if (!positiveInteger(values.workingDays, 365)) errors.workingDays = 'Scegli da 1 a 365 giorni interi.'
  if (!orderStates.includes(body.status)) errors.status = 'Seleziona lo stato.'
  return { body, errors }
}

export function lineEstimate(product, quantity) {
  if (!product || !positiveInteger(quantity)) return null
  const cents = Math.round(product.price * 100) * Number(quantity)
  return Number.isSafeInteger(cents) ? cents / 100 : null
}

export function validateLine(values, data) {
  const errors = {}
  const body = {
    workOrderId: Number(values.workOrderId),
    productId: Number(values.productId),
    quantity: Number(values.quantity),
  }
  const product = data.products.find((p) => p.id === body.productId && p.active)
  if (!data.orders.some((o) => o.id === body.workOrderId)) errors.workOrderId = 'Ordine non trovato.'
  if (!product) errors.productId = 'Scegli un prodotto attivo.'
  if (!positiveInteger(values.quantity)) errors.quantity = 'Inserisci un numero intero positivo.'
  else if (product && lineEstimate(product, values.quantity) === null) errors.quantity = 'Importo troppo elevato.'
  return { body, errors }
}

export function validateTask(values, data) {
  const customTreatment = values.treatmentType === other[0]
  const customMetal = values.metalType === other[0]
  const errors = {}
  const body = {
    workOrderId: Number(values.workOrderId),
    description: values.description.trim(),
    treatmentType: (customTreatment ? values.customTreatment : values.treatmentType).trim(),
    status: values.status,
    startDate: values.startDate,
    completionDate: null,
    cost: parseMoney(values.cost),
  }
  // L'operatore conosce l'ID, ma solo il server può verificare l'esistenza dell'ordine.
  if (!positiveInteger(values.workOrderId, Number.MAX_SAFE_INTEGER) ||
      (data.orders && !data.orders.some((o) => o.id === body.workOrderId))) {
    errors.workOrderId = 'Indica un ordine valido.'
  }
  if (!taskStates.includes(body.status)) errors.status = 'Seleziona lo stato.'
  if (!body.description) errors.description = 'Inserisci la descrizione.'
  if (!body.treatmentType) errors[customTreatment ? 'customTreatment' : 'treatmentType'] = 'Indica il trattamento.'
  if (body.cost === null) errors.cost = 'Usa un costo non negativo con massimo due decimali.'
  if (!validDate(body.startDate)) errors.startDate = 'Indica la data di inizio.'
  if (body.status === 'COMPLETATA') {
    body.completionDate = values.completionDate
    if (!validDate(body.completionDate)) errors.completionDate = 'Indica la data di fine.'
    else if (body.completionDate < body.startDate) errors.completionDate = 'La fine precede l’inizio.'
  }
  // Il tipo determina l'URL. Nel JSON vanno solo i campi del DTO corrispondente.
  if (values.workItemType === 'PLATING') {
    body.metalType = (customMetal ? values.customMetal : values.metalType).trim()
    if (!body.metalType) errors[customMetal ? 'customMetal' : 'metalType'] = 'Indica il metallo.'
    const thickness = String(values.thickness).trim().replace(',', '.')
    body.thickness = Number(thickness)
    if (!/^\d+([.]\d+)?$/.test(thickness) || !Number.isFinite(body.thickness) || body.thickness <= 0) {
      errors.thickness = 'Indica uno spessore positivo.'
    }
  } else if (values.workItemType === 'QUALITY_CONTROL') {
    body.inspectorName = values.inspectorName.trim()
    body.inspectionResult = values.inspectionResult.trim()
    body.notes = values.notes.trim()
    if (!body.inspectorName) errors.inspectorName = 'Indica chi esegue il controllo.'
    if (!body.inspectionResult) errors.inspectionResult = 'Inserisci l’esito.'
  } else {
    errors.workItemType = 'Tipo di lavorazione non riconosciuto.'
  }
  return { body, errors }
}
