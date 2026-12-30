import { readable } from '../services/domain.js'

// Codice salvato, etichetta mostrata, metallo proposto.
export const treatments = [
  ['DORATURA', 'Doratura', 'ORO'],
  ['DORATURA_NICKEL_FREE', 'Doratura Nickel Free', 'ORO'],
  ['DORATURA_VINTAGE', 'Doratura Vintage', 'ORO'],
  ['PALLADIATURA', 'Palladiatura', 'PALLADIO'],
  ['PALLADIATURA_NICKEL_FREE', 'Palladiatura Nickel Free', 'PALLADIO'],
  ['PALLADIATURA_VINTAGE', 'Palladiatura Vintage', 'PALLADIO'],
  ['NICHELATURA', 'Nichelatura', 'NICHEL'],
  ['RAMATURA', 'Ramatura', 'RAME'],
  ['RODIATURA', 'Rodiatura', 'RODIO'],
  ['RUTENIATURA', 'Ruteniatura', 'RUTENIO'],
  ['ARGENTATURA', 'Argentatura', 'ARGENTO'],
  ['BRONZATURA', 'Bronzatura', 'BRONZO'],
]

export const metals = ['ORO', 'PALLADIO', 'NICHEL', 'RAME', 'BRONZO', 'RODIO', 'ARGENTO', 'RUTENIO']
  .map((metal) => [metal, readable(metal)])

export const checks = [['CONTROLLO_FINALE', 'Controllo finale']]
export const results = [['IN ATTESA', 'In attesa'], ['POSITIVO', 'Positivo'], ['NEGATIVO', 'Negativo']]
export const other = ['__OTHER__', 'Altro (specificare)']

function findOption(options, value) {
  const name = value?.trim().toUpperCase().replaceAll('_', ' ')
  return options.find(([code]) => code.replaceAll('_', ' ') === name)
}

export function optionLabel(options, value) {
  const option = findOption(options, value)
  return option ? option[1] : value
}

// Per i dati già presenti mostriamo l'etichetta standard senza riscrivere il valore.
export function optionsFor(options, value) {
  if (!value || value === other[0]) return options
  const match = findOption(options, value)
  if (match) return options.map((row) => row === match ? [value, row[1]] : row)
  // Esiti storici come "POSITIVO CON RISERVA" restano selezionati in modifica.
  return [...options, [value, value]]
}

// Un valore libero già salvato si riapre nel campo personalizzato.
export function prepareTask(values) {
  const next = { ...values, customTreatment: '', customMetal: '' }
  const plating = values.workItemType === 'PLATING'
  const options = plating ? treatments : checks
  if (values.treatmentType && !findOption(options, values.treatmentType)) {
    next.treatmentType = other[0]
    next.customTreatment = values.treatmentType
  }
  if (plating && values.metalType && !findOption(metals, values.metalType)) {
    next.metalType = other[0]
    next.customMetal = values.metalType
  }
  return next
}

export function changeTask(current, field, value) {
  const next = { ...current, [field]: value }
  if (field === 'status' && value !== 'COMPLETATA') next.completionDate = ''
  if (field === 'workItemType' && value !== current.workItemType) {
    next.treatmentType = value === 'QUALITY_CONTROL' ? 'CONTROLLO_FINALE' : ''
    next.metalType = ''
    next.customTreatment = ''
    next.customMetal = ''
    if (value === 'QUALITY_CONTROL' && !next.inspectionResult) next.inspectionResult = 'IN ATTESA'
  }
  // Il suggerimento cambia solo scegliendo un nuovo trattamento, mai all'apertura.
  if (field === 'treatmentType' && current.workItemType === 'PLATING') {
    const selected = findOption(treatments, value)
    next.metalType = selected ? selected[2] : ''
  }
  return next
}
