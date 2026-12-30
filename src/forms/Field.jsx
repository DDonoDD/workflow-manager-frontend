export default function Field({ values, errors, set, name, label, options, wide, type = 'text', maxLength = 255, required = false, ...props }) {
  const error = errors[name]
  const common = {
    name,
    id: name,
    value: values[name],
    onChange: (e) => set(name, e.target.value),
    required,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? name + '-error' : undefined,
    ...props,
  }
  return (
    <div className={wide ? 'span2' : ''}>
      <label htmlFor={name}>
        {label}
        {required && ' *'}
      </label>
      {options ? (
        <select {...common}>
          <option value="">Seleziona…</option>
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      ) : (
        <input {...common} type={type} maxLength={maxLength} />
      )}
      {error && (
        <small className="invalid" id={name + '-error'}>
          {error}
        </small>
      )}
    </div>
  )
}
