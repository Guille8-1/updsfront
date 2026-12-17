import { PageShell } from '../components/PageShell'

interface StatCard {
  label: string
  value: number | string
  description: string
}

const initialStats: StatCard[] = [
  {
    label: 'Empleados',
    value: '--',
    description: 'Total empleados registrados',
  },
  {
    label: 'Sedes',
    value: '--',
    description: 'Oficinas Activas Ubicaciones',
  },
  {
    label: 'Gerentes / Encargados',
    value: '--',
    description: 'Gerentes o admins',
  },
]

export function DashboardPage() {
  return (
    <PageShell
      title="Dashboard"
      subtitle="General overview of human resources metrics."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {initialStats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-lg border border-blue-100 border-t-4 border-t-sky-600 bg-white p-5 shadow-xs"
          >
            <p className="text-md font-semibold text-sky-700">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold text-blue-950">{stat.value}</p>
            <p className="mt-1 text-sm text-slate-500">{stat.description}</p>
          </article>
        ))}
      </div>
    </PageShell>
  )
}
