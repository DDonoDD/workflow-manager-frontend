import test from 'node:test'
import assert from 'node:assert/strict'
import { store, login, loadData, logout, saveRecord } from '../src/redux/store.js'

// Ogni test usa dati in memoria, senza collegarsi al server o al database.
const memory = new Map()
const storage = {
  getItem: (key) => memory.get(key),
  setItem: (key, value) => memory.set(key, value),
  removeItem: (key) => memory.delete(key),
}
for (const name of ['sessionStorage', 'localStorage']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: storage })
}

const { dispatch, getState } = store
const body = { name: 'Finiture' }

test.beforeEach(() => {
  dispatch(logout())
  memory.clear()
  globalThis.fetch = () => { throw new Error('Richiesta inattesa') }
})

async function start(role, demo = true) {
  if (demo) {
    await dispatch(login({ demo: true, role }))
  } else {
    globalThis.fetch = async (url) => {
      if (url === '/api/auth/login') {
        return Response.json({ role, token: 'test', email: 'account@example.test' })
      }
      return Response.json([])
    }
    await dispatch(login({ email: 'account@example.test', password: 'test' }))
  }
  await dispatch(loadData())
  assert.equal(getState().status, 'ready')
}

test('Aprire la demo cancella il messaggio di accesso non riuscito', async () => {
  globalThis.fetch = async () => new Response(null, { status: 401 })
  await dispatch(login({ email: 'account@example.test', password: 'test' }))
  assert.equal(getState().status, 'error')
  dispatch({ type: 'OPEN_DEMO' })
  assert.equal(getState().error, '')
  assert.equal(getState().status, 'idle')
})

test('Passando alla demo le risposte tardive del login non cambiano la sessione', async () => {
  for (const status of [200, 401]) {
    globalThis.fetch = async () => Response.json({
      token: 'test', role: 'MANAGER', email: 'account@example.test',
    }, { status })
    const pending = dispatch(login({ email: 'account@example.test', password: 'test' }))
    dispatch({ type: 'OPEN_DEMO' })
    await dispatch(login({ demo: true, role: 'OPERATOR' }))
    await pending
    assert.equal(getState().session.demo, true)
    assert.equal(getState().session.role, 'OPERATOR')
    assert.equal(getState().error, '')
  }
})

test('Operatore limitato alle lavorazioni', async () => {
  await start('OPERATOR')
  assert.deepEqual(Object.keys(getState().data), ['tasks'])
  await assert.rejects(dispatch(saveRecord({ key: 'categories', body })), /non consentita/)
})

test('Utenti in sola lettura anche per ADMIN', async () => {
  await start('ADMIN')
  await assert.rejects(dispatch(saveRecord({ key: 'users', id: 1, remove: true })), /non consentita/)
})

test('In demo il totale segue inserimento, modifica e rimozione della riga', async () => {
  await start('MANAGER')
  const order = await dispatch(saveRecord({ key: 'orders', body: {
    orderNumber: 'PROVA', customerId: 1, orderDate: '2026-12-30', workingDays: 5,
  } }))
  const product = await dispatch(saveRecord({ key: 'products', body: {
    name: 'Spilla', active: true, price: 8.5, categoryId: 1,
  } }))
  const total = () => getState().data.orders.find((item) => item.id === order.id).totalAmount
  const row = { workOrderId: order.id, productId: product.id, quantity: 3 }
  const line = await dispatch(saveRecord({ key: 'lines', body: row }))
  assert.equal(total(), 25.5)
  await dispatch(saveRecord({ key: 'lines', id: line.id, body: { ...row, quantity: 4 } }))
  assert.equal(total(), 34)
  await dispatch(saveRecord({ key: 'lines', id: line.id, remove: true }))
  assert.equal(total(), 0)
})

test('Un body mancante non elimina un elemento', async () => {
  await start('ADMIN')
  await assert.rejects(dispatch(saveRecord({ key: 'orders', id: 1 })), /Dati mancanti/)
  await assert.rejects(dispatch(saveRecord({ key: 'orders', remove: true })), /ID obbligatorio/)
})

test('Il Thunk usa metodo, URL e Bearer corretti e rilegge i dati', async () => {
  await start('OPERATOR', false)
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push([options.method, url, options.headers.Authorization])
    if (options.method === 'GET') return Response.json([])
    if (options.method === 'DELETE') return new Response(null, { status: 204 })
    return Response.json({ id: 3 })
  }
  const task = { key: 'tasks', type: 'PLATING', body: { description: 'Doratura' } }
  await dispatch(saveRecord(task))
  await dispatch(saveRecord({ ...task, id: 3 }))
  await dispatch(saveRecord({ key: 'tasks', id: 3, remove: true }))
  const read = ['GET', '/api/work-items', 'Bearer test']
  assert.deepEqual(calls, [
    ['POST', '/api/work-items/plating', 'Bearer test'], read,
    ['PUT', '/api/work-items/3/plating', 'Bearer test'], read,
    ['DELETE', '/api/work-items/3', 'Bearer test'], read,
  ])
})

test('Un conflitto non chiude la sessione e conserva i dati', async () => {
  await start('MANAGER', false)
  const previous = getState().data
  globalThis.fetch = async () => Response.json({ message: 'Duplicato' }, { status: 409 })
  await assert.rejects(dispatch(saveRecord({ key: 'categories', body })), /Duplicato/)
  assert.equal(getState().saveError, 'Duplicato')
  assert.equal(getState().session.role, 'MANAGER')
  assert.equal(getState().data, previous)
  assert.equal(getState().saving, false)
})

test('Un 401 durante la scrittura chiude la sessione', async () => {
  await start('MANAGER', false)
  globalThis.fetch = async () => new Response(null, { status: 401 })
  await assert.rejects(dispatch(saveRecord({ key: 'categories', body })), /scaduta/)
  assert.equal(getState().session, null)
  assert.equal(memory.has('wf.session'), false)
})

test('Se la rilettura fallisce il nuovo tentativo non ripete la POST', async () => {
  await start('MANAGER', false)
  let writes = 0
  globalThis.fetch = async (url, options) => {
    if (options.method === 'GET') return new Response(null, { status: 500 })
    writes++
    return Response.json({ id: 7 })
  }
  await dispatch(saveRecord({ key: 'categories', body }))
  assert.equal(getState().status, 'error')
  await dispatch(loadData())
  assert.equal(writes, 1)
})
