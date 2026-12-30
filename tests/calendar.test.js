import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchHolidays } from '../src/services/api.js'
import { platingDetails } from '../src/services/domain.js'

test('Calendario pubblico senza credenziali, festività nazionali ordinate per data', async (t) => {
  const first = { name: 'Epiphany', date: '2027-01-06', nationalHoliday: true }
  const last = { name: 'Christmas Day', date: '2027-12-25', nationalHoliday: true }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(url.endsWith('/IT/2027'))
    assert.equal(options.credentials, 'omit')
    assert.equal(options.headers?.Authorization, undefined)
    return Response.json([last, { nationalHoliday: false }, first])
  })
  assert.deepEqual(await fetchHolidays(2027), [first, last])
})

test('Un errore HTTP o una data impossibile non producono un calendario valido', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  await assert.rejects(fetchHolidays(2027))
  mock.mock.mockImplementation(async () => Response.json([
    { name: 'Test', date: '2027-02-29', nationalHoliday: true },
  ]))
  await assert.rejects(fetchHolidays(2027))
})

test('Le lavorazioni incomplete mostrano solo i dettagli disponibili', () => {
  assert.equal(platingDetails({ metalType: null, thickness: null }), 'Dati non disponibili')
  assert.equal(platingDetails({ metalType: 'ORO' }), 'Oro')
  assert.equal(platingDetails({ thickness: 0.35 }), '0,35 µm')
  assert.equal(platingDetails({ metalType: 'ORO', thickness: 0.35 }), 'Oro · 0,35 µm')
})

test('Anno non supportato e connessione assente producono errori distinti', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ errors: { year: ['Unsupported year'] } }, { status: 400 }))
  await assert.rejects(fetchHolidays(2024), { unsupportedYear: true })
  request.mock.mockImplementation(async () => { throw new TypeError('Offline') })
  await assert.rejects(fetchHolidays(2025), (error) => !error.unsupportedYear)
})
