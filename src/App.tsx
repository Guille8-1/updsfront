import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { AsistenciasPage } from './pages/AsistenciasPage'
import { CargosPage } from './pages/CargosPage'
import { ContratosPage } from './pages/ContratosPage'
import { DashboardPage } from './pages/DashboardPage'
import { DepartmentsPage } from './pages/DepartmentsPage'
import { DocumentosPage } from './pages/DocumentosPage'
import { EmployeesPage } from './pages/EmployeesPage'
import { NominaPage } from './pages/NominaPage'
import { OfficesPage } from './pages/OfficesPage'
import { RolesPage } from './pages/RolesPage'
import { TurnosPage } from './pages/TurnosPage'
import { UsuariosPage } from './pages/UsuariosPage'
import { VacationsPage } from './pages/VacationsPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="offices" element={<OfficesPage />} />
          <Route path="positions" element={<CargosPage />} />
          <Route path="departments" element={<DepartmentsPage />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="vacations" element={<VacationsPage />} />
          <Route path="shifts" element={<TurnosPage />} />
          <Route path="attendance" element={<AsistenciasPage />} />
          <Route path="contracts" element={<ContratosPage />} />
          <Route path="documents" element={<DocumentosPage />} />
          <Route path="payroll" element={<NominaPage />} />
          <Route path="users" element={<UsuariosPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
