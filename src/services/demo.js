import { demoHolidays } from './demoHolidays.js'
import { delivery, shift, today, resourcesFor } from './domain.js'

const storageKey = 'wf.demo.v1'

function samples() {
  const customers = [
    'Firenze Accessori',
    'Atelier Vanni',
    'Bardi Metalli',
    'Forma Firenze',
    'Luce Gioielli',
    'Pelle Toscana',
    'Studio Riva',
    'Valdarno Design',
    'Alba Minuterie',
    'Linea Prato',
  ].map((companyName, i) => ({
    id: i + 1,
    companyName,
    email: 'ufficio' + (i + 1) + '@example.test',
    city: ['Firenze', 'Arezzo', 'Montevarchi', 'Prato'][i % 4],
  }))
  const categories = ['Accessori moda', 'Gioielleria', 'Minuterie'].map((name, i) => ({ id: i + 1, name }))
  const products = [
    'Fibbia ovale',
    'Bracciale rigido',
    'Rivetto bombato',
    'Moschettone',
    'Anello satinato',
    'Bottone a pressione',
    'Chiusura a girello',
    'Ciondolo',
    'Occhiello',
  ].map((name, i) => ({
    id: i + 1,
    name,
    categoryId: (i % 3) + 1,
    sku: 'ART-00' + (i + 1),
    active: true,
    price: [7.6, 18, 1.4, 6, 12.5, 2.4, 8.6, 15, 2.8][i],
    stockQuantity: 500 + i * 40,
  }))
  const orders = [],
    lines = [],
    tasks = []
  const states = [
    'IN_LAVORAZIONE',
    'DA_AVVIARE',
    'IN_LAVORAZIONE',
    'COMPLETATO',
    'DA_AVVIARE',
    'IN_LAVORAZIONE',
    'CONSEGNATO',
  ]
  const metals = [
    ['ORO', 'DORATURA'],
    ['RODIO', 'RODIATURA'],
    ['PALLADIO', 'PALLADIATURA'],
    ['RUTENIO', 'RUTENIATURA'],
  ]
  const now = today()
  for (let i = 0; i < 28; i++) {
    const id = 128 - i
    const status = states[i % states.length]
    const orderDate = shift(
      now,
      -[0, 0, 0, 1, 2, 2, 2, 2, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 12][i],
    )
    const workingDays = [3, 5, 4, 1, 7, 5, 2, 8, 9, 10][i % 10]
    const orderNumber = 'WO-' + orderDate.slice(0, 4) + '-' + id
    orders.push({
      id,
      orderNumber,
      status,
      orderDate,
      workingDays,
      customerId: (i % customers.length) + 1,
      deliveryDate: delivery(orderDate, workingDays, demoHolidays),
    })
    const product = products[i % products.length]
    const quantity = 50 + (i % 7) * 25
    lines.push({ id, workOrderId: id, productId: product.id, quantity, unitPrice: product.price })
    if (status === 'DA_AVVIARE') continue
    const [metalType, treatmentType] = metals[i % metals.length]
    const finished = status !== 'IN_LAVORAZIONE'
    tasks.push({
      id,
      workOrderId: id,
      workItemType: 'PLATING',
      description: product.name + ' · ' + metalType.toLowerCase(),
      status: finished ? 'COMPLETATA' : status,
      startDate: orderDate,
      completionDate: finished ? orderDate : null,
      cost: 85 + i,
      metalType,
      treatmentType,
      thickness: 0.3 + (i % 2),
    })
  }
  const users = ['ADMIN', 'MANAGER', 'OPERATOR'].map((role, i) => ({
    id: i + 1,
    role,
    firstName: ['Andrea', 'Giulia', 'Marco'][i],
    lastName: ['Neri', 'Conti', 'Gori'][i],
    email: role.toLowerCase() + '@example.test',
  }))
  return { customers, orders, products, lines, categories, tasks, users }
}

function read() {
  if (!localStorage.getItem(storageKey)) localStorage.setItem(storageKey, JSON.stringify(samples()))
  return JSON.parse(localStorage.getItem(storageKey))
}

export function demoData(role) {
  const data = read()
  const { orders, customers, lines, products, categories, tasks } = data
  for (const product of products)
    product.categoryName = categories.find((c) => c.id === product.categoryId)?.name
  for (const line of lines) {
    const product = products.find((p) => p.id === line.productId)
    line.productName = product.name
    line.productSku = product.sku
    line.subtotal = (line.quantity * Math.round(line.unitPrice * 100)) / 100
  }
  for (const order of orders) {
    const c = customers.find((c) => c.id === order.customerId)
    order.customerCompanyName = c.companyName
    order.customerFirstName = c.firstName
    order.customerLastName = c.lastName
    order.totalAmount = lines
      .filter((l) => l.workOrderId === order.id)
      .reduce((sum, l) => sum + Math.round(l.subtotal * 100), 0) / 100
  }
  for (const task of tasks) task.orderNumber = orders.find((o) => o.id === task.workOrderId).orderNumber
  return Object.fromEntries(resourcesFor(role).map((key) => [key, data[key]]))
}

// Come sul server, una riga conserva il prezzo unitario applicato al salvataggio.
export function changeDemo({ key, id, body, type }) {
  const data = read()
  const items = data[key]
  const index = items.findIndex((item) => item.id === id)
  if (id && index === -1) throw new Error('Elemento non trovato. Aggiorna i dati.')
  if (!body) {
    const references = {
      customers: data.orders.some((o) => o.customerId === id),
      categories: data.products.some((p) => p.categoryId === id),
      products: data.lines.some((l) => l.productId === id),
      orders: [...data.tasks, ...data.lines].some((item) => item.workOrderId === id),
    }
    if (references[key]) throw new Error('Elemento in uso. Rimuovi prima i collegamenti.')
    items.splice(index, 1)
  } else {
    const record = { ...body, id: id || Math.max(0, ...items.map((item) => item.id)) + 1 }
    if (key === 'orders') record.deliveryDate = delivery(body.orderDate, body.workingDays, demoHolidays)
    if (key === 'lines')
      record.unitPrice = data.products.find((p) => p.id === body.productId && p.active).price
    if (key === 'tasks') record.workItemType = type
    if (body.workOrderId && !data.orders.some((o) => o.id === body.workOrderId))
      throw new Error('Ordine non trovato.')
    if (id) items[index] = record
    else items.unshift(record)
    localStorage.setItem(storageKey, JSON.stringify(data))
    return record
  }
  localStorage.setItem(storageKey, JSON.stringify(data))
}

export function resetDemo() {
  localStorage.removeItem(storageKey)
}
