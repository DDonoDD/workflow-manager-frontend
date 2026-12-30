import { configureStore } from '@reduxjs/toolkit'
import { request } from '../services/api'
import { roles, paths, resourcesFor } from '../services/domain'
import { demoData } from '../services/demo'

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
}

function reducer(state = initialState, action) {
  switch (action.type) {
    case 'LOGIN_LOADING':
      return { ...initialState, status: 'loading' }
    case 'LOGIN_SUCCESS':
      return { ...initialState, session: action.payload }
    case 'LOGIN_ERROR':
      return { ...initialState, status: 'error', error: action.payload }
    case 'LOGOUT':
      return { ...initialState, notice: action.payload }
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
  return async (dispatch) => {
    dispatch({ type: 'LOGIN_LOADING' })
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
      dispatch({ type: 'LOGIN_SUCCESS', payload: session })
    } catch (error) {
      dispatch({ type: 'LOGIN_ERROR', payload: error.message })
    }
  }
}

export function loadData() {
  return async (dispatch, getState) => {
    const session = getState().session
    if (!session) return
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
