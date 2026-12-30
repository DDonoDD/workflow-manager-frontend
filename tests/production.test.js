import test from 'node:test'
import assert from 'node:assert/strict'
import { customerName, delivery, resourcePath } from '../src/services/domain.js'
import { demoHolidays } from '../src/services/demoHolidays.js'
import {
  productionValues, validateOrder, validateLine, validateTask, lineEstimate,
} from '../src/forms/production.js'

const data = {
  customers: [{ id: 1 }],
  orders: [{ id: 4, orderNumber: 'WO-1' }],
  products: [{ id: 3, active: true, price: 8.5 }, { id: 8, active: false, price: 9 }],
}
const order = {
  orderNumber: ' WO-1 ', customerId: '1', orderDate: '2026-12-30',
  workingDays: '5', status: 'DA_AVVIARE', deliveryDate: '2026-12-31', totalAmount: 999,
}
const task = {
  ...productionValues('tasks', null, 4), description: 'Prova', startDate: '2026-12-30',
  treatmentType: 'DORATURA', cost: '12,75', metalType: 'ORO', thickness: '0,3',
}

test('Modifica ordine senza inviare totale e consegna calcolati dal server', () => {
  const result = validateOrder(order, data, 4)
  assert.deepEqual(result.errors, {})
  assert.deepEqual(result.body, {
    orderNumber: 'WO-1', customerId: 1, orderDate: '2026-12-30', workingDays: 5, status: 'DA_AVVIARE',
  })
  assert.equal(delivery(result.body.orderDate, result.body.workingDays, demoHolidays), '2027-01-08')
})

test('Numero duplicato, cliente assente, data impossibile e limiti del calendario', () => {
  const result = validateOrder({ ...order, orderNumber: 'wo-1', customerId: '42', orderDate: '2026-02-29' }, data)
  assert.ok(result.errors.orderNumber && result.errors.customerId && result.errors.orderDate)
  for (const workingDays of [0, 366, 2.5, '1e2']) {
    assert.ok(validateOrder({ ...order, workingDays }, data, 4).errors.workingDays)
  }
  assert.equal(validateOrder({ ...order, workingDays: 365 }, data, 4).errors.workingDays, undefined)
  assert.equal(customerName({ id: 8, companyName: '  ' }), 'Cliente senza nome · ID 8')
})

test('Riga con prodotto attivo e quantità intera, senza prezzi nel DTO', () => {
  const row = { ...productionValues('lines', null, 4), productId: '3', quantity: '3', subtotal: 5 }
  assert.deepEqual(validateLine(row, data), { errors: {}, body: { productId: 3, workOrderId: 4, quantity: 3 } })
  assert.equal(lineEstimate(data.products[0], row.quantity), 25.5)
  assert.equal(lineEstimate({ price: 0.1 }, 3), 0.3)
  assert.ok(validateLine({ ...row, productId: 8 }, data).errors.productId)
  for (const quantity of [0, -1, 1.5, '2e3', 2147483648]) {
    assert.ok(validateLine({ ...row, quantity }, data).errors.quantity)
  }
})

test('Galvanica con spessore positivo, costo a due decimali e soli campi pertinenti', () => {
  const { body, errors } = validateTask({ ...task, notes: 'Escludere' }, data)
  assert.deepEqual(errors, {})
  assert.equal(body.thickness, 0.3)
  assert.equal(body.cost, 12.75)
  assert.equal(body.completionDate, null)
  assert.ok(!('notes' in body) && !('workItemType' in body))
  assert.equal(resourcePath('tasks', null, task.workItemType), 'work-items/plating')
  const invalid = validateTask({ ...task, thickness: 0, cost: '1,234', metalType: ' ' }, data)
  assert.ok(invalid.errors.thickness && invalid.errors.cost && invalid.errors.metalType)
})

test('La fine è obbligatoria solo per completata e non può precedere l’inizio', () => {
  const done = { ...task, status: 'COMPLETATA' }
  assert.ok(validateTask(done, data).errors.completionDate)
  assert.ok(validateTask({ ...done, completionDate: '2026-12-29' }, data).errors.completionDate)
  assert.deepEqual(validateTask({ ...done, completionDate: task.startDate }, data).errors, {})
  for (const status of ['DA_AVVIARE', 'IN_LAVORAZIONE', 'ANNULLATA']) {
    const reopened = { ...task, status, completionDate: task.startDate }
    assert.equal(productionValues('tasks', reopened).completionDate, '')
    assert.equal(validateTask(reopened, data).body.completionDate, null)
  }
})

test('Il controllo qualità usa un DTO specifico anche per un operatore senza lista ordini', () => {
  const check = { ...task, workItemType: 'QUALITY_CONTROL', treatmentType: 'CONTROLLO_FINALE' }
  const invalid = validateTask(check, {})
  assert.ok(invalid.errors.inspectionResult && invalid.errors.inspectorName)
  const { body, errors } = validateTask({
    ...check, inspectorName: 'Operatore', inspectionResult: 'POSITIVO', notes: ' Conforme ',
  }, { tasks: [] })
  assert.deepEqual(errors, {})
  assert.equal(body.notes, 'Conforme')
  assert.ok(!('metalType' in body) && !('thickness' in body))
  assert.equal(resourcePath('tasks', 17, check.workItemType), 'work-items/17/quality-control')
  assert.equal(resourcePath('tasks', 17), 'work-items/17')
  assert.ok(validateTask({ ...check, workOrderId: '0' }, {}).errors.workOrderId)
  assert.ok(validateTask({ ...check, workOrderId: '88' }, data).errors.workOrderId)
})
