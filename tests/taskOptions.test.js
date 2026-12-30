import test from 'node:test'
import assert from 'node:assert/strict'
import { changeTask, treatments, metals, other, optionsFor, results } from '../src/forms/taskOptions.js'
import { productionValues, validateTask } from '../src/forms/production.js'

const task = {
  ...productionValues('tasks', null, 5),
  description: 'Finitura', startDate: '2026-12-30', thickness: '0,35', cost: '125,50',
}

test('I dodici trattamenti propongono metalli selezionabili e modificabili', () => {
  assert.equal(new Set(treatments.map(([code]) => code)).size, 12)
  for (const [code, , metal] of treatments) {
    const row = changeTask(task, 'treatmentType', code)
    assert.equal(row.metalType, metal)
    assert.ok(metals.some(([value]) => value === metal))
  }
  const vintage = changeTask(task, 'treatmentType', 'PALLADIATURA_VINTAGE')
  assert.equal(vintage.metalType, 'PALLADIO')
  const manual = changeTask(vintage, 'metalType', 'ARGENTO')
  assert.equal(productionValues('tasks', manual).metalType, 'ARGENTO')
  const gold = changeTask(manual, 'treatmentType', 'DORATURA_NICKEL_FREE')
  assert.equal(gold.metalType, 'ORO')
})

test('Altro richiede un valore esplicito, poi invia solo i campi previsti da Spring', () => {
  const custom = { ...task, treatmentType: other[0], metalType: other[0] }
  const { errors } = validateTask(custom, {})
  assert.ok(errors.customTreatment && errors.customMetal)
  const saved = validateTask({ ...custom, customTreatment: ' Satinatura ', customMetal: ' Ottone ' }, {})
  assert.deepEqual(saved.errors, {})
  assert.equal(saved.body.treatmentType, 'Satinatura')
  assert.equal(saved.body.metalType, 'Ottone')
  assert.ok(!('customTreatment' in saved.body) && !('customMetal' in saved.body))
  const reopened = productionValues('tasks', { ...saved.body, workItemType: 'PLATING' })
  assert.equal(reopened.customTreatment, 'Satinatura')
  assert.equal(reopened.customMetal, 'Ottone')
  assert.deepEqual(validateTask(reopened, {}).body, saved.body)
})

test('Il controllo parte in attesa e può chiudersi con esito negativo', () => {
  const plating = changeTask(task, 'treatmentType', 'DORATURA')
  const check = changeTask(plating, 'workItemType', 'QUALITY_CONTROL')
  assert.equal(check.treatmentType, 'CONTROLLO_FINALE')
  assert.equal(check.inspectionResult, 'IN ATTESA')
  const result = validateTask({
    ...check, inspectorName: 'Test', inspectionResult: 'NEGATIVO',
    status: 'COMPLETATA', completionDate: check.startDate,
  }, {})
  assert.deepEqual(result.errors, {})
  assert.equal(result.body.inspectionResult, 'NEGATIVO')
  assert.ok(!('metalType' in result.body))
  assert.equal(changeTask(check, 'workItemType', 'PLATING').treatmentType, '')
})

test('I dati precedenti rimangono leggibili senza modificare il testo originale', () => {
  const options = optionsFor(results, 'in attesa')
  assert.deepEqual(options, [['in attesa', 'In attesa'], ['POSITIVO', 'Positivo'], ['NEGATIVO', 'Negativo']])
  assert.equal(optionsFor(results, 'POSITIVO CON RISERVA').at(-1)[0], 'POSITIVO CON RISERVA')
  const old = productionValues('tasks', { ...task, treatmentType: 'Doratura Vintage', metalType: 'Oro' })
  assert.equal(old.treatmentType, 'Doratura Vintage')
  assert.equal(old.metalType, 'Oro')
})
