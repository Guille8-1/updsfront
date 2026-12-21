import { useEffect, useState } from 'react'
import { hrApi } from '../api/hrApi'
import { PageShell } from '../components/PageShell'

interface DashboardCounts {
  empleados: number | string
  sedes: number | string
  gerentes: number | string
}

export function DashboardPage() {
  const [counts, setCounts] = useState<DashboardCounts>({
    empleados: '--',
    sedes: '--',
    gerentes: '--',
  })

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([hrApi.getEmpleados(), hrApi.getSedes(), hrApi.getCargos()]).then(
      ([empRes, sedesRes, cargosRes]) => {
        if (cancelled) return
        setCounts({
          empleados: empRes.status === 'fulfilled' ? empRes.value.length : '--',
          sedes: sedesRes.status === 'fulfilled' ? sedesRes.value.length : '--',
          gerentes:
            cargosRes.status === 'fulfilled'
              ? cargosRes.value.filter(
                  (c) =>
                    c.nivel_jerarquico <= 2 ||
                    c.nombre.toLowerCase().includes('gerente') ||
                    c.nombre.toLowerCase().includes('jefe'),
                ).length
              : '--',
        })
      },
    )

    return () => {
      cancelled = true
    }
  }, [])

  const stats = [
    {
      label: 'Empleados',
      value: counts.empleados,
      description: 'Total registered employees',
    },
    {
      label: 'Sedes (Offices)',
      value: counts.sedes,
      description: 'Active office locations',
    },
    {
      label: 'Gerentes / Encargados',
      value: counts.gerentes,
      description: 'Managerial roles defined',
    },
  ]

  return (
    <PageShell title="Dashboard" subtitle="General overview of human resources metrics.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-lg border border-blue-100 border-t-4 border-t-blue-600 bg-white p-5 shadow-xs"
          >
            <p className="text-sm font-medium text-blue-700">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold text-blue-950">{stat.value}</p>
            <p className="mt-1 text-xs text-slate-500">{stat.description}</p>
          </article>
        ))}
      </div>
    </PageShell>
  )
}
