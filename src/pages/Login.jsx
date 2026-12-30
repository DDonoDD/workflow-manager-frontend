import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, FlaskConical, ShieldCheck, UserRound } from 'lucide-react'
import { login } from '../redux/store'
import { roles } from '../services/domain'
import { Brand } from '../components/Brand'
import LayersDiagram from '../components/LayersDiagram'

export default function Login({ demo = false }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [role, setRole] = useState('ADMIN')
  const busy = useSelector((state) => state.status === 'loading')
  const error = useSelector((state) => state.error)
  const notice = useSelector((state) => state.notice)
  const dispatch = useDispatch()

  useEffect(() => {
    if (demo) dispatch({ type: 'OPEN_DEMO' })
  }, [demo, dispatch])

  function submit(event) {
    event.preventDefault()
    if (busy) return
    if (demo) dispatch(login({ demo: true, role }))
    else dispatch(login({ email: email.trim(), password }))
  }

  let buttonText = 'Accedi'
  if (demo) buttonText = 'Entra nella demo'
  if (busy) buttonText = 'Accesso…'

  return (
    <div className="login">
      <section className="cover">
        <Brand />
        <LayersDiagram />
        <div className="cover-copy">
          <div className="caption">Reparto galvanica</div>
          <h2>Ordini e lavorazioni</h2>
          <p>Segui ogni commessa dalla richiesta del cliente al controllo qualità.</p>
        </div>
      </section>
      <main>
        <form className="access" onSubmit={submit}>
          <div className="caption">WorkFlow Manager</div>
          <h1>{demo ? 'Scegli un ruolo' : 'Accedi'}</h1>
          <p>
            {demo
              ? 'Esplora il gestionale con dati di prova salvati nel browser.'
              : 'Inserisci le credenziali del tuo account di reparto.'}
          </p>
          {demo ? (
            <div className="role-list">
              {Object.entries(roles).map(([key, name], i) => {
                const Icon = [ShieldCheck, UserRound, FlaskConical][i]
                return (
                  <label key={key} className={role === key ? 'selected' : ''}>
                    <Icon size={20} />
                    <span>
                      {name}
                      <small>
                        {
                          [
                            'Lavorazioni, ordini, clienti e utenti',
                            'Lavorazioni, ordini e clienti',
                            'Lavorazioni',
                          ][i]
                        }
                      </small>
                    </span>
                    <input type="radio" name="role" checked={role === key} onChange={() => setRole(key)} />
                  </label>
                )
              })}
            </div>
          ) : (
            <>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@azienda.it"
              />
              <label className="mt-3" htmlFor="password">
                Password
              </label>
              <div className="password">
                <input
                  id="password"
                  autoComplete="current-password"
                  type={visible ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Inserisci la password"
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={visible ? 'Nascondi password' : 'Mostra password'}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </>
          )}
          {(error || notice) && (
            <div role="alert" className="warning mt-3">
              {error || notice}
            </div>
          )}
          <button disabled={busy} className="btnw w-100 mt-4">
            {buttonText}
            <ArrowRight size={18} />
          </button>
          <div className="or">oppure</div>
          <Link className="btnw secondary w-100" to={demo ? '/' : '/demo'}>
            {demo ? 'Accedi con il tuo account' : 'Prova la demo'}
          </Link>
        </form>
      </main>
    </div>
  )
}
