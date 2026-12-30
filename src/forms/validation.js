// I campi iniziali corrispondono ai DTO di scrittura. ID e dati calcolati restano fuori.
const defaults = {
  customers: {
    companyName: '', firstName: '', lastName: '', email: '',
    phone: '', vatNumber: '', city: '', address: '',
  },
  categories: { name: '', description: '' },
  products: {
    name: '', sku: '', categoryId: '', price: '', stockQuantity: '',
    active: true, description: '',
  },
}

export function initialValues(kind, item) {
  const values = { ...defaults[kind] }
  for (const field in values) {
    values[field] = item?.[field] ?? values[field]
  }
  return values
}

// Accetta il separatore italiano o il punto, senza arrotondare cifre in eccesso.
export function parseMoney(value) {
  const text = String(value).trim()
  if (!/^\d+([.,]\d{1,2})?$/.test(text)) return null
  const amount = Number(text.replace(',', '.'))
  if (!Number.isSafeInteger(Math.round(amount * 100))) return null
  return amount
}

export function validate(kind, values, data, id) {
  const body = initialValues(kind, values)
  const errors = {}
  for (const field in body) {
    if (typeof body[field] === 'string') body[field] = body[field].trim()
  }

  function checkDuplicate(field) {
    const value = body[field]
    if (!value || errors[field]) return
    const duplicate = data[kind].some((row) =>
      row.id !== id && row[field]?.trim().toLowerCase() === value.toLowerCase()
    )
    if (duplicate) errors[field] = 'Valore già presente.'
  }

  if (kind === 'customers') {
    if (!body.companyName && (!body.firstName || !body.lastName)) {
      errors.companyName = 'Inserisci la ragione sociale oppure nome e cognome.'
    }
    if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      errors.email = 'Inserisci un indirizzo email valido.'
    }
    if (body.phone && !/^\+?[\d\s()./-]+$/.test(body.phone)) {
      errors.phone = 'Controlla il numero di telefono.'
    } else if (body.phone && body.phone.replace(/\D/g, '').length < 5) {
      errors.phone = 'Inserisci almeno cinque cifre.'
    }
    checkDuplicate('email')
    checkDuplicate('vatNumber')
  }

  if (kind === 'categories') {
    if (!body.name) errors.name = 'Inserisci il nome della categoria.'
    checkDuplicate('name')
  }

  if (kind === 'products') {
    if (!body.name) errors.name = 'Inserisci il nome del prodotto.'
    if (!body.sku) errors.sku = 'Inserisci il codice SKU.'
    checkDuplicate('sku')
    body.categoryId = Number(body.categoryId)
    if (!data.categories.some((category) => category.id === body.categoryId)) {
      errors.categoryId = 'Seleziona una categoria esistente.'
    }
    body.price = parseMoney(body.price)
    if (body.price === null) errors.price = 'Usa un prezzo non negativo con massimo due decimali.'
    if (!/^\d+$/.test(body.stockQuantity) || Number(body.stockQuantity) > 2147483647) {
      errors.stockQuantity = 'Inserisci un intero da 0 a 2147483647.'
    } else {
      body.stockQuantity = Number(body.stockQuantity)
    }
  }
  return { body, errors }
}
