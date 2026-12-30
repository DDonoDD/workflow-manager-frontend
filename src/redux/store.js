import { configureStore } from '@reduxjs/toolkit'
import { request } from '../services/api.js'
import { roles, paths, resourcesFor, resourcePath } from '../services/domain.js'
import { demoData, changeDemo } from '../services/demo.js'

const sessionKey = 'wf.session'

function validSession(session) {
  if (!session || !Object.hasOwn(roles, session.role)) return false
  if (session.demo === true) return !session.token
  return typeof session.token === 'string' && session.token.length > 0 &&
    typeof session.email === 'string' && session.email.length > 0
}

function restoreSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey))
    if (validSession(saved)) return saved
  } catch {
    // Se il browser blocca la memoria della scheda, il login resta disponibile.
  }
  return null
}

const initialState = {
  session: null,
  data: {},
  status: 'idle',
  error: '',
  notice: '',
  saving: false,
  saveError: '',
}

function reducer(state = initialState, action) {
  switch (action.type) {
    case 'OPEN_DEMO':
      return initialState
    case 'LOGIN_LOADING':
      return { ...initialState, status: 'loading' }
    case 'LOGIN_SUCCESS':
      return { ...initialState, session: action.payload }
    case 'LOGIN_ERROR':
      return { ...initialState, status: 'error', error: action.payload }
    case 'LOGOUT':
      return { ...initialState, notice: action.payload }
    case 'SAVE_LOADING':
      return { ...state, saving: true, saveError: '' }
    case 'SAVE_SUCCESS':
      return { ...state, saving: false, saveError: '' }
    case 'SAVE_ERROR':
      return { ...state, saving: false, saveError: action.payload }
    case 'DATA_LOADING':
      return { ...state, status: 'loading', error: '' }
    case 'DATA_SUCCESS':
      return { ...state, status: 'ready', data: action.payload }
    case 'DATA_ERROR':
      return { ...state, status: 'error', error: action.payload }
    default:
      return state
  }
}

export const store = configureStore({
  reducer,
  preloadedState: { ...initialState, session: restoreSession() },
  devTools: false,
})

export function logout(message = '') {
  return { type: 'LOGOUT', payload: message }
}

export function login(credentials) {
  return async (dispatch, getState) => {
    dispatch({ type: 'LOGIN_LOADING' })
    const pending = getState()
    try {
      let session
      if (credentials.demo === true) {
        const role = credentials.role
        session = { demo: true, role, email: role.toLowerCase() + '@example.test' }
      } else {
        const result = await request('auth/login', {
          method: 'POST',
          body: { email: credentials.email, password: credentials.password },
        })
        session = { token: result.token, email: result.email, role: result.role, demo: false }
      }
      if (!validSession(session)) throw new Error('Risposta di accesso non valida.')
      // Se nel frattempo è stata aperta la demo, ignoriamo la vecchia risposta.
      if (getState() !== pending) return
      dispatch({ type: 'LOGIN_SUCCESS', payload: session })
    } catch (error) {
      if (getState() !== pending) return
      dispatch({ type: 'LOGIN_ERROR', payload: error.message })
    }
  }
}

export function loadData() {
  return async (dispatch, getState) => {
    const session = getState().session
    if (!session || getState().saving || getState().status === 'loading') return
    dispatch({ type: 'DATA_LOADING' })
    try {
      if (session.demo) {
        dispatch({ type: 'DATA_SUCCESS', payload: demoData(session.role) })
        return
      }
      const data = {}
      for (const key of resourcesFor(session.role)) {
        const rows = await request(paths[key], { token: session.token })
        // Un logout durante la richiesta invalida i risultati della vecchia sessione.
        if (getState().session !== session) return
        if (!Array.isArray(rows)) throw new Error('Formato inatteso per ' + paths[key])
        data[key] = rows
      }
      dispatch({ type: 'DATA_SUCCESS', payload: data })
    } catch (error) {
      if (getState().session !== session) return
      if (error.expired) dispatch(logout(error.message))
      else dispatch({ type: 'DATA_ERROR', payload: error.message })
    }
  }
}

// La cancellazione richiede una scelta esplicita, anche se il form è vuoto.
export function saveRecord({ key, id, body, type, remove = false }) {
  return async (dispatch, getState) => {
    const { session, saving, status } = getState()
    if (!session || key === 'users' || !resourcesFor(session.role).includes(key)) {
      throw new Error('Operazione non consentita.')
    }
    if (saving || status !== 'ready') throw new Error('Attendi il caricamento dei dati.')
    if (id != null && (!Number.isInteger(id) || id < 1)) throw new Error('ID non valido.')
    if (remove && !id) throw new Error('ID obbligatorio per eliminare.')
    if (!remove && !body) throw new Error('Dati mancanti.')
    if (key === 'tasks' && !remove && !['PLATING', 'QUALITY_CONTROL'].includes(type)) {
      throw new Error('Tipo di lavorazione non valido.')
    }

    let method = 'POST'
    if (id) method = 'PUT'
    if (remove) {
      method = 'DELETE'
      body = undefined
      type = undefined
    }

    dispatch({ type: 'SAVE_LOADING' })
    let result
    try {
      if (session.demo) {
        result = changeDemo({ key, id, body, type })
      } else {
        const path = resourcePath(key, id, type)
        result = await request(path, { method, token: session.token, body })
      }
    } catch (error) {
      if (getState().session === session) {
        if (error.expired) dispatch(logout(error.message))
        else dispatch({ type: 'SAVE_ERROR', payload: error.message })
      }
      throw error
    }

    if (getState().session !== session) return
    dispatch({ type: 'SAVE_SUCCESS' })
    // Dopo la scrittura rileggiamo anche i totali calcolati da Spring.
    // In caso di errore di lettura, Riprova ripete soltanto le GET.
    await dispatch(loadData())
    return result
  }
}

let previousSession = store.getState().session
store.subscribe(() => {
  const session = store.getState().session
  if (session === previousSession) return
  previousSession = session
  try {
    if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session))
    else sessionStorage.removeItem(sessionKey)
  } catch {
    // La sessione resta nello store fino alla chiusura o al refresh.
  }
})
