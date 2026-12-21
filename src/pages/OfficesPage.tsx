import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Empleado, Sede } from '../types/hr'

function getEmpleadoNombre(emp: Empleado): string {
  const raw = emp as unknown as Record<string, unknown>
  const nombres = String(raw.nombres ?? raw.nombre ?? '')
  const primerApellido = String(raw.primer_apellido ?? '')
  const segundoApellido = String(raw.segundo_apellido ?? '')
  return [nombres, primerApellido, segundoApellido].filter(Boolean).join(' ') || `Empleado #${emp.id}`
}

interface SedeForm {
  nombre: string
  ciudad: string
  direccion: string
  zona_horaria: string
  empleado_id: string
  status: string
}

const initialForm: SedeForm = {
  nombre: '',
  ciudad: '',
  direccion: '',
  zona_horaria: 'America/La_Paz',
  empleado_id: '',
  status: '1',
}

const DEFAULT_USER = 'admin'

export function OfficesPage() {
  const [sedes, setSedes] = useState<Sede[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [form, setForm] = useState<SedeForm>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof SedeForm, string>>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  async function refreshSedes() {
    try {
      setApiError(null)
      const data = await hrApi.getSedes()
      setSedes(data)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al cargar sedes.')
    }
  }

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([hrApi.getSedes(), hrApi.getEmpleados()])
      .then(([sedesRes, empleadosRes]) => {
        if (cancelled) return

        if (sedesRes.status === 'fulfilled') {
          setSedes(sedesRes.value)
        } else {
          setApiError(
            sedesRes.reason instanceof Error
              ? sedesRes.reason.message
              : 'Error al cargar sedes.',
          )
        }

        if (empleadosRes.status === 'fulfilled') {
          setEmpleados(empleadosRes.value)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  function validate(): boolean {
    const nextErrors: Partial<Record<keyof SedeForm, string>> = {}

    if (!form.nombre.trim()) nextErrors.nombre = 'El nombre de la sede es requerido.'
    if (!form.ciudad.trim()) nextErrors.ciudad = 'La ciudad es requerida.'
    if (!form.direccion.trim()) nextErrors.direccion = 'La dirección es requerida.'
    if (!form.zona_horaria.trim()) nextErrors.zona_horaria = 'La zona horaria es requerida.'

    const empleadoId = Number(form.empleado_id)
    if (!form.empleado_id || Number.isNaN(empleadoId) || empleadoId < 1) {
      nextErrors.empleado_id = 'Seleccione un encargado.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!validate()) return

    try {
      setSubmitting(true)
      setApiError(null)
      await hrApi.createSede({
        nombre: form.nombre.trim(),
        ciudad: form.ciudad.trim(),
        direccion: form.direccion.trim(),
        zona_horaria: form.zona_horaria.trim(),
        empleado_id: Number(form.empleado_id),
        usuario: DEFAULT_USER,
        status: Number(form.status),
      })
      setForm(initialForm)
      setErrors({})
      await refreshSedes()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al guardar la sede.')
    } finally {
      setSubmitting(false)
    }
  }

  const empleadoMap = useMemo(
    () => new Map(empleados.map((emp) => [emp.id, getEmpleadoNombre(emp)])),
    [empleados],
  )

  const tableData = useMemo(
    () =>
      sedes.map((sede) => ({
        nombre: sede.nombre,
        ciudad: sede.ciudad,
        direccion: sede.direccion,
        zona_horaria: sede.zona_horaria,
        encargado: empleadoMap.get(sede.empleado_id) ?? sede.empleado_id,
        usuario: sede.usuario,
        estado: Number(sede.status) === 1 ? 'Activo' : 'Inactivo',
      })),
    [sedes, empleadoMap],
  )

  const columns = useMemo(
    () => [
      { title: 'Nombre', data: 'nombre' },
      { title: 'Ciudad', data: 'ciudad' },
      { title: 'Dirección', data: 'direccion' },
      { title: 'Zona Horaria', data: 'zona_horaria' },
      { title: 'Encargado', data: 'encargado' },
      { title: 'Usuario', data: 'usuario' },
      { title: 'Estado', data: 'estado' },
    ],
    [],
  )

  return (
    <PageShell title="Sedes" subtitle="Create and manage company offices and locations.">
      <div className="space-y-6">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nueva Sede</h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="sede-nombre" label="Nombre" required error={errors.nombre}>
              <input
                id="sede-nombre"
                type="text"
                placeholder="Ej. Sede Central La Paz"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="sede-ciudad" label="Ciudad" required error={errors.ciudad}>
              <input
                id="sede-ciudad"
                type="text"
                placeholder="Ej. La Paz"
                value={form.ciudad}
                onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="sede-direccion" label="Dirección" required error={errors.direccion}>
              <input
                id="sede-direccion"
                type="text"
                placeholder="Ej. Av. 16 de Julio #1479, Centro"
                value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="sede-zona" label="Zona Horaria" required error={errors.zona_horaria}>
              <input
                id="sede-zona"
                type="text"
                placeholder="Ej. America/La_Paz"
                value={form.zona_horaria}
                onChange={(e) => setForm({ ...form, zona_horaria: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="sede-empleado"
              label="Encargado"
              required
              error={errors.empleado_id}
            >
              <select
                id="sede-empleado"
                value={form.empleado_id}
                onChange={(e) => setForm({ ...form, empleado_id: e.target.value })}
                className={inputClassName}
              >
                <option value="">Seleccione un encargado</option>
                {empleados.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {getEmpleadoNombre(emp)}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="sede-status" label="Estado">
              <select
                id="sede-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputClassName}
              >
                <option value="1">Activo (1)</option>
                <option value="0">Inactivo (0)</option>
              </select>
            </FormField>
          </div>

          {apiError && (
            <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {apiError}
            </p>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar Sede'}
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-lg border border-blue-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-6 py-3">
            <h2 className="text-sm font-semibold text-blue-950">Sedes Registradas</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {sedes.length}
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando sedes...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay sedes registradas todavía."
              itemLabel="sedes"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
