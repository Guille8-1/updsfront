import { NavLink } from 'react-router'

interface NavItem {
  to: string
  label: string
}

const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard' },
  { to: '/employees', label: 'Empleados' },
  { to: '/offices', label: 'Sedes' },
  { to: '/positions', label: 'Cargos' },
  { to: '/departments', label: 'Departamentos' },
  { to: '/roles', label: 'Roles' },
  { to: '/vacations', label: 'Vacaciones' },
  { to: '/shifts', label: 'Turnos' },
  { to: '/attendance', label: 'Asistencias' },
  { to: '/contracts', label: 'Contratos' },
  { to: '/documents', label: 'Documentos' },
  { to: '/payroll', label: 'Nómina' },
  { to: '/users', label: 'Usuarios' },
]

export function Navbar() {
  return (
    <header className="border-b border-blue-800 bg-sky-800 shadow-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <NavLink to="/" className="text-lg font-semibold tracking-tight text-white">
          UPDS - Recursos Humanos
        </NavLink>

        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${isActive
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-blue-100 hover:bg-sky-600 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
