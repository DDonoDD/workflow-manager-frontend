import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { loadData, logout } from '../redux/store'
import { roles } from '../services/domain'
import { Brand } from '../components/Brand'

function Count({ label, rows }) {
  return (
    <div className="col">
      <div className="border rounded-3 bg-white p-3 h-100">
        <h2>{label}</h2>
        <strong className="fs-2">{rows.length}</strong>
      </div>
    </div>
  )
}

export default function Home() {
  const dispatch = useDispatch()
  const session = useSelector((state) => state.session)
  const data = useSelector((state) => state.data)
  const status = useSelector((state) => state.status)
  const error = useSelector((state) => state.error)

  useEffect(() => {
    dispatch(loadData())
  }, [dispatch])

  return (
    <main className="container py-4">
      <header className="d-flex justify-content-between align-items-center mb-5">
        <Brand />
        <button className="btnw secondary" onClick={() => dispatch(logout())}>Esci</button>
      </header>
      <p className="caption">{session.demo ? 'Demo · Dati di prova' : 'Spring Boot · Sessione JWT'}</p>
      <h1 className="my-2">Reparto galvanica</h1>
      <p className="mb-4">Profilo · {roles[session.role]}</p>
      {status === 'loading' && <p role="status">Caricamento dati…</p>}
      {status === 'error' && (
        <div className="warning" role="alert">
          {error}
          <button className="btnw secondary" onClick={() => dispatch(loadData())}>Riprova</button>
        </div>
      )}
      {status === 'ready' && (
        <section className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
          <Count label="Lavorazioni" rows={data.tasks} />
          {session.role !== 'OPERATOR' && (
            <>
              <Count label="Ordini" rows={data.orders} />
              <Count label="Clienti" rows={data.customers} />
            </>
          )}
          {session.role === 'ADMIN' && <Count label="Utenti" rows={data.users} />}
        </section>
      )}
    </main>
  )
}
