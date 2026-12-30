import { useSelector } from 'react-redux'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login'
import Home from './pages/Home'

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
      <Route path="/" element={<Home />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
