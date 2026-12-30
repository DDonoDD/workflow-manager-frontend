import Field from './Field'

export function CustomerFields(fields) {
  return (
    <>
      <p className="hint span2">
        Per un’azienda indica la ragione sociale. Per un privato indica nome e cognome.
      </p>
      <Field {...fields} name="companyName" label="Ragione sociale" wide maxLength={150} />
      <Field {...fields} name="firstName" label="Nome" maxLength={100} />
      <Field {...fields} name="lastName" label="Cognome" maxLength={100} />
      <Field {...fields} name="email" label="Email" type="email" maxLength={150} />
      <Field {...fields} name="phone" label="Telefono" type="tel" maxLength={30} />
      <Field {...fields} name="vatNumber" label="Partita IVA" maxLength={30} />
      <Field {...fields} name="city" label="Città" maxLength={100} />
      <Field {...fields} name="address" label="Indirizzo" wide />
    </>
  )
}

export function CategoryFields(fields) {
  return (
    <>
      <Field {...fields} name="name" label="Nome" wide required maxLength={100} />
      <Field {...fields} name="description" label="Descrizione" wide maxLength={1000} />
    </>
  )
}

export function ProductFields({ categories, ...fields }) {
  const { values, set } = fields
  return (
    <>
      <Field {...fields} name="name" label="Nome prodotto" wide required />
      <Field {...fields} name="sku" label="Codice SKU" maxLength={100} required />
      <Field
        {...fields}
        name="categoryId"
        label="Categoria"
        required
        options={categories.map((c) => [c.id, c.name])}
      />
      <Field {...fields} name="price" label="Prezzo unitario (€)" inputMode="decimal" placeholder="8,50" required />
      <Field {...fields} name="stockQuantity" label="Giacenza (pz)" inputMode="numeric" required />
      <Field {...fields} name="description" label="Descrizione" maxLength={1000} wide />
      <label className="check span2">
        <input type="checkbox" checked={values.active} onChange={(e) => set('active', e.target.checked)} />{' '}
        Prodotto attivo
      </label>
    </>
  )
}
