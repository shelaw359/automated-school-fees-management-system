import { Route, Routes } from 'react-router'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { STAFF_ROLES } from './auth/roles'
import { AppShell } from './components/AppShell'
import { PortalLayout } from './components/PortalLayout'
import { StaffLayout } from './components/StaffLayout'
import { ChildAccountPage } from './pages/ChildAccountPage'
import { FeesPage } from './pages/FeesPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { NotFound } from './pages/NotFound'
import { ParentDetailPage } from './pages/ParentDetailPage'
import { ParentNewPage } from './pages/ParentNewPage'
import { ParentsPage } from './pages/ParentsPage'
import { PortalHome } from './pages/PortalHome'
import { ReceiptPage } from './pages/ReceiptPage'
import { RemindersPage } from './pages/RemindersPage'
import { StaffHome } from './pages/StaffHome'
import { StudentEditPage } from './pages/StudentEditPage'
import { StudentNewPage } from './pages/StudentNewPage'
import { StudentsPage } from './pages/StudentsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login/parent" element={<LoginPage portal="parent" />} />
      <Route path="/login/staff" element={<LoginPage portal="staff" />} />

      <Route element={<ProtectedRoute allow={['PARENT']} />}>
        <Route element={<AppShell />}>
          <Route element={<PortalLayout />}>
            <Route path="/portal" element={<PortalHome />} />
            <Route path="/portal/children/:id" element={<ChildAccountPage />} />
            <Route path="/portal/receipts/:receiptNumber" element={<ReceiptPage />} />
            <Route path="/portal/reminders" element={<RemindersPage />} />
          </Route>
        </Route>
      </Route>

      <Route element={<ProtectedRoute allow={STAFF_ROLES} />}>
        <Route element={<AppShell />}>
          <Route element={<StaffLayout />}>
            <Route path="/staff" element={<StaffHome />} />
            <Route path="/staff/students" element={<StudentsPage />} />
            <Route path="/staff/fees" element={<FeesPage />} />

            <Route element={<ProtectedRoute allow={['BURSAR', 'ADMIN']} />}>
              <Route path="/staff/parents" element={<ParentsPage />} />
              <Route path="/staff/parents/new" element={<ParentNewPage />} />
              <Route path="/staff/parents/:id" element={<ParentDetailPage />} />
              <Route path="/staff/students/new" element={<StudentNewPage />} />
              <Route path="/staff/students/:id" element={<StudentEditPage />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}