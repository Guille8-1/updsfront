import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Departamento } from '../types/hr'

interface DepartamentoForm {
  nombre: string
  descripcion: string
  status: string
}

const initialForm: DepartamentoForm = {
  nombre: '',
  descripcion: '',
  status: '1',
}

const DEFAULT_USER = 'admin'

export function DepartmentsPage() {
  const [departamentos, setDepartamentos] = useState<Departamento[]>([])
  const [form, setForm] = useState<DepartamentoForm>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof DepartamentoForm, string>>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  async function refreshDepartamentos() {
    try {
      setApiError(null)
      const data = await hrApi.getDepartamentos()
      setDepartamentos(data)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al cargar departamentos.')
    }
  }

  useEffect(() => {
    let cancelled = false

    hrApi
      .getDepartamentos()
      .then((data) => {
        if (!cancelled) setDepartamentos(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setApiError(err instanceof Error ? err.message : 'Error al cargar departamentos.')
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
    const nextErrors: Partial<Record<keyof DepartamentoForm, string>> = {}

    if (!form.nombre.trim()) {
      nextErrors.nombre = 'El nombre es requerido.'
    }
    if (!form.descripcion.trim()) {
      nextErrors.descripcion = 'La descripción es requerida.'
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
      await hrApi.createDepartamento({
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim(),
        usuario: DEFAULT_USER,
        status: Number(form.status),
      })
      setForm(initialForm)
      setErrors({})
      await refreshDepartamentos()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al guardar el departamento.')
    } finally {
      setSubmitting(false)
    }
  }

  const tableData = useMemo(
    () =>
      departamentos.map((dept) => ({
        nombre: dept.nombre,
        descripcion: dept.descripcion,
        usuario: dept.usuario,
        estado: Number(dept.status) === 1 ? 'Activo' : 'Inactivo',
      })),
    [departamentos],
  )

  const columns = useMemo(
    () => [
      { title: 'Nombre', data: 'nombre' },
      { title: 'Descripción', data: 'descripcion' },
      { title: 'Usuario', data: 'usuario' },
      { title: 'Estado', data: 'estado' },
    ],
    [],
  )

  return (
    <PageShell title="Departamentos" subtitle="Create and manage organization departments.">
      <div className="space-y-6">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Departamento</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="dept-nombre" label="Nombre" required error={errors.nombre}>
              <input
                id="dept-nombre"
                type="text"
                placeholder="Ej. Tecnologia"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="dept-status" label="Estado">
              <select
                id="dept-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputClassName}
              >
                <option value="1">Activo (1)</option>
                <option value="0">Inactivo (0)</option>
              </select>
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                id="dept-descripcion"
                label="Descripción"
                required
                error={errors.descripcion}
              >
                <textarea
                  id="dept-descripcion"
                  rows={2}
                  placeholder="Ej. Desarrollo de software, soporte tecnico e infraestructura"
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
          </div>

          {apiError && (
            <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {"Testeando mi error de conexion"}
            </p>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar Departamento'}
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-lg border border-blue-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-6 py-3">
            <h2 className="text-sm font-semibold text-blue-950">Departamentos Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {departamentos.length}
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando departamentos...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay departamentos registrados todavía."
              itemLabel="departamentos"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
