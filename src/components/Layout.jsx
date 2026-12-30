import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { LogOut, RefreshCw, Menu, X } from 'lucide-react'
import { loadData, logout } from '../redux/store'
import { roles } from '../services/domain'
import { Brand } from './Brand'
import '../styles/workspace.css'

export default function Layout() {
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const session = useSelector((state) => state.session)
  const status = useSelector((state) => state.status)
  const data = useSelector((state) => state.data)
  const error = useSelector((state) => state.error)
  const dispatch = useDispatch()
  const ready = status === 'ready' || (status === 'loading' && Array.isArray(data.tasks))
  const office = session.role !== 'OPERATOR'

  useEffect(() => {
    dispatch(loadData())
  }, [dispatch, session])

  useEffect(() => {
    setMenu(false)
    window.scrollTo(0, 0)
  }, [pathname])

  function refresh() {
    setMenu(false)
    dispatch(loadData())
  }

  return (
    <div className="workspace">
      <header className="topbar" onKeyDown={(e) => {
        if (e.key === 'Escape') setMenu(false)
      }}>
        <div className="identity">
          <Brand />
          <span className="department">Reparto galvanica</span>
          <div className="profile">
            <strong>{roles[session.role]}</strong>
            <small>{session.demo ? 'Modalità demo' : 'Spring Boot · JWT'}</small>
          </div>
          <button className="tool" aria-label="Aggiorna dati" title="Aggiorna dati"
            onClick={refresh} disabled={status === 'loading'}>
            <RefreshCw size={17} className={status === 'loading' ? 'spin' : ''} />
          </button>
          <button className="tool" onClick={() => dispatch(logout())} aria-label="Esci">
            <LogOut size={17} /><span>Esci</span>
          </button>
          <button className="tool menu-toggle" aria-label="Menu" aria-expanded={menu}
            aria-controls="navigation" onClick={() => setMenu(!menu)}>
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        <nav id="navigation" aria-label="Principale" className={menu ? 'expanded' : ''}
          onClick={() => setMenu(false)}>
          <NavLink end to="/">Agenda</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          {office && <NavLink to="/ordini">Ordini</NavLink>}
          <NavLink to="/lavorazioni">Lavorazioni</NavLink>
          {office && (
            <>
              <NavLink to="/calendario">Calendario</NavLink>
              <NavLink to="/clienti">Clienti</NavLink>
              <NavLink to="/prodotti">Prodotti</NavLink>
              <NavLink to="/categorie">Categorie</NavLink>
            </>
          )}
          {session.role === 'ADMIN' && <NavLink to="/utenti">Utenti</NavLink>}
        </nav>
      </header>
      <main>
        {status === 'error' && (
          <div className="warning" role="alert">
            {error}
            <button className="btnw secondary compact" onClick={refresh}>Riprova</button>
          </div>
        )}
        {!ready && status !== 'error' && <p role="status">Caricamento dati…</p>}
        {ready && <Outlet />}
      </main>
    </div>
  )
}
