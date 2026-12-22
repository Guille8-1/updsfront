import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Cargo } from '../types/hr'

const DEFAULT_USER = 'admin'

interface CargoForm {
  nombre: string
  nivel_jerarquico: string
  salario_actual: string
  status: string
}

const initialForm: CargoForm = {
  nombre: '',
  nivel_jerarquico: '1',
  salario_actual: '',
  status: '1',
}

export function CargosPage() {
  const [cargos, setCargos] = useState<Cargo[]>([])
  const [form, setForm] = useState<CargoForm>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof CargoForm, string>>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [updateForm, setUpdateForm] = useState({ id: '', salario_actual: '' })
  const [deleteId, setDeleteId] = useState('')

  async function refreshCargos() {
    try {
      setApiError(null)
      const data = await hrApi.getCargos()
      setCargos(data)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al cargar cargos.')
    }
  }

  useEffect(() => {
    let cancelled = false

    hrApi
      .getCargos()
      .then((data) => {
        if (!cancelled) setCargos(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setApiError(err instanceof Error ? err.message : 'Error al cargar cargos.')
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
    const nextErrors: Partial<Record<keyof CargoForm, string>> = {}

    if (!form.nombre.trim()) {
      nextErrors.nombre = 'El nombre del cargo es requerido.'
    }
    const nivel = Number(form.nivel_jerarquico)
    if (!form.nivel_jerarquico || Number.isNaN(nivel) || nivel < 1) {
      nextErrors.nivel_jerarquico = 'Ingrese un nivel jerárquico válido (mínimo 1).'
    }
    const salario = Number(form.salario_actual)
    if (!form.salario_actual || Number.isNaN(salario) || salario <= 0) {
      nextErrors.salario_actual = 'Ingrese un salario mayor a 0.'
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
      await hrApi.createCargo({
        nombre: form.nombre.trim(),
        nivel_jerarquico: Number(form.nivel_jerarquico),
        salario_actual: Number(form.salario_actual),
        status: Number(form.status),
      })
      setForm(initialForm)
      setErrors({})
      await refreshCargos()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al guardar el cargo.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdateSalario(e: FormEvent) {
    e.preventDefault()
    const salario = Number(updateForm.salario_actual)
    if (!updateForm.id || !updateForm.salario_actual || Number.isNaN(salario) || salario <= 0) {
      setApiError('Complete ID y un salario válido mayor a 0.')
      return
    }
    try {
      setApiError(null)
      await hrApi.updateCargoSalario(Number(updateForm.id), {
        salario_actual: salario,
        usuario: DEFAULT_USER,
      })
      setUpdateForm({ id: '', salario_actual: '' })
      await refreshCargos()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar salario.')
    }
  }

  async function handleDeleteCargo(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteCargo(Number(deleteId))
      setDeleteId('')
      await refreshCargos()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar cargo.')
    }
  }

  const tableData = useMemo(
    () =>
      cargos.map((cargo) => ({
        id: getEntityId(cargo, 'cargo_id'),
        nombre: cargo.nombre,
        nivel_jerarquico: cargo.nivel_jerarquico,
        salario_actual: Number(cargo.salario_actual).toLocaleString(),
        estado: Number(cargo.status) === 1 ? 'Activo' : 'Inactivo',
      })),
    [cargos],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Nombre', data: 'nombre' },
      { title: 'Nivel Jerárquico', data: 'nivel_jerarquico' },
      { title: 'Salario Actual', data: 'salario_actual' },
      { title: 'Estado', data: 'estado' },
    ],
    [],
  )

  return (
    <PageShell title="Cargos" subtitle="Create and manage job positions and salary levels.">
      <div className="space-y-6">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Cargo</h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField id="cargo-nombre" label="Nombre" required error={errors.nombre}>
              <input
                id="cargo-nombre"
                type="text"
                placeholder="Ej. Analista de Sistemas"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="cargo-nivel"
              label="Nivel Jerárquico"
              required
              error={errors.nivel_jerarquico}
            >
              <input
                id="cargo-nivel"
                type="number"
                min={1}
                value={form.nivel_jerarquico}
                onChange={(e) => setForm({ ...form, nivel_jerarquico: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="cargo-salario"
              label="Salario Actual"
              required
              error={errors.salario_actual}
            >
              <input
                id="cargo-salario"
                type="number"
                min={0}
                step="0.01"
                placeholder="Ej. 7500"
                value={form.salario_actual}
                onChange={(e) => setForm({ ...form, salario_actual: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="cargo-status" label="Estado">
              <select
                id="cargo-status"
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
              {submitting ? 'Guardando...' : 'Guardar Cargo'}
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdateSalario}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="cargo-upd-id" label="ID">
                <input
                  id="cargo-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="flex-1">
              <FormField id="cargo-upd-sal" label="Nuevo Salario">
                <input
                  id="cargo-upd-sal"
                  type="number"
                  min={1}
                  placeholder="Ej. 8500"
                  value={updateForm.salario_actual}
                  onChange={(e) => setUpdateForm({ ...updateForm, salario_actual: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Salario
            </button>
          </form>

          <form
            onSubmit={handleDeleteCargo}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="cargo-del-id" label="Eliminar Cargo (ID)">
                <input
                  id="cargo-del-id"
                  type="number"
                  min={1}
                  placeholder="ID"
                  value={deleteId}
                  onChange={(e) => setDeleteId(e.target.value)}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Eliminar
            </button>
          </form>
        </div>

        <div className="overflow-hidden rounded-lg border border-blue-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-6 py-3">
            <h2 className="text-sm font-semibold text-blue-950">Cargos Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {cargos.length}
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando cargos...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay cargos registrados todavía."
              itemLabel="cargos"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
