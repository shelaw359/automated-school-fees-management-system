import { Route, Routes } from 'react-router'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { STAFF_ROLES } from './auth/roles'
import { AppShell } from './components/AppShell'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { NotFound } from './pages/NotFound'
import { PortalHome } from './pages/PortalHome'
import { StaffHome } from './pages/StaffHome'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login/parent" element={<LoginPage portal="parent" />} />
      <Route path="/login/staff" element={<LoginPage portal="staff" />} />

      <Route element={<ProtectedRoute allow={['PARENT']} />}>
        <Route element={<AppShell />}>
          <Route path="/portal" element={<PortalHome />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allow={STAFF_ROLES} />}>
        <Route element={<AppShell />}>
          <Route path="/staff" element={<StaffHome />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}