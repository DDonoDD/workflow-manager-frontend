import { useSelector } from 'react-redux'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login'
import Home from './pages/Home'

import Layout from './components/Layout'
import Calendar from './pages/Calendar'
import Dashboard from './pages/Dashboard'
import Lists from './pages/Lists'
import OrderDetail from './pages/OrderDetail'

export default function App() {
  const session = useSelector((state) => state.session)

  if (!session) {
    return (
      <Routes>
        <Route path="/" element={<Login key="login" />} />
        <Route path="/demo" element={<Login key="demo" demo />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="lavorazioni" element={<Lists key="tasks" kind="tasks" />} />
        {session.role !== 'OPERATOR' && (
          <>
            <Route path="calendario" element={<Calendar />} />
            <Route path="ordini" element={<Lists key="orders" kind="orders" />} />
            <Route path="ordini/:id" element={<OrderDetail />} />
            <Route path="clienti" element={<Lists key="customers" kind="customers" />} />
            <Route path="prodotti" element={<Lists key="products" kind="products" />} />
            <Route path="categorie" element={<Lists key="categories" kind="categories" />} />
          </>
        )}
        {session.role === 'ADMIN' && <Route path="utenti" element={<Lists key="users" kind="users" />} />}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
