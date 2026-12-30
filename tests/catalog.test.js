import test from 'node:test'
import assert from 'node:assert/strict'
import { initialValues, parseMoney, validate } from '../src/forms/validation.js'

const data = {
  customers: [{ id: 1, email: 'cliente@example.test', vatNumber: '12345' }],
  categories: [{ id: 2, name: 'Finiture' }],
  products: [{ id: 3, sku: 'A101' }],
}

test('Per il cliente serve una ragione sociale o un nominativo completo', () => {
  const check = (values) => validate('customers', values, data).errors
  assert.ok(check({ companyName: '  ', firstName: 'Luca' }).companyName)
  assert.deepEqual(check({ firstName: 'Luca', lastName: 'Rossi' }), {})
  assert.deepEqual(check({ companyName: 'Esempio' }), {})
})

test('Email e telefono non validi sono segnalati accanto al campo', () => {
  const result = validate('customers', { companyName: 'Test', email: 'a@', phone: 'abc' }, data)
  assert.ok(result.errors.email)
  assert.ok(result.errors.phone)
})

test('Email e partita IVA non possono duplicare un altro cliente', () => {
  const values = { companyName: 'Test', email: 'Cliente@example.test ', vatNumber: '12345' }
  const { errors } = validate('customers', values, data)
  assert.ok(errors.email && errors.vatNumber)
  assert.deepEqual(validate('customers', values, data, 1).errors, {})
})

test('Il nome categoria è obbligatorio e univoco senza distinzione di maiuscole', () => {
  assert.ok(validate('categories', { name: '   ' }, data).errors.name)
  assert.ok(validate('categories', { name: ' finiture ' }, data).errors.name)
  assert.deepEqual(validate('categories', { name: 'Finiture' }, data, 2).errors, {})
})

test('Importi: virgola e punto ammessi, terzo decimale rifiutato', () => {
  assert.equal(parseMoney('8,50'), 8.5)
  assert.equal(parseMoney('8.50'), 8.5)
  assert.equal(parseMoney('0'), 0)
  for (const invalid of ['1,234', '1.234', '1e2', '-1', '', '1,2.3']) {
    assert.equal(parseMoney(invalid), null)
  }
})

test('Il prodotto invia solo i campi del DTO, con importi, booleani e ID corretti', () => {
  const item = { id: 3, name: ' Anello ', sku: 'A101', categoryId: '2', categoryName: 'Finiture',
    price: '8,50', stockQuantity: '0', active: false, description: null }
  const result = validate('products', initialValues('products', item), data, 3)
  assert.deepEqual(result.errors, {})
  assert.deepEqual(result.body, { name: 'Anello', sku: 'A101', categoryId: 2, price: 8.5,
    stockQuantity: 0, active: false, description: '' })
})

test('Prodotto: categoria inesistente, SKU duplicato, prezzo e giacenza non validi', () => {
  const { errors } = validate('products', {
    name: 'Spilla', sku: 'a101', categoryId: '8', price: '1,234', stockQuantity: '1.2',
  }, data)
  assert.ok(errors.categoryId && errors.sku && errors.price && errors.stockQuantity)
})
