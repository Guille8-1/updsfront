import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Rol } from '../types/hr'

interface RolForm {
  nombre: string
  descripcion: string
}

const initialForm: RolForm = {
  nombre: '',
  descripcion: '',
}

const DEFAULT_USER = 'admin'

function formatDate(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export function RolesPage() {
  const [roles, setRoles] = useState<Rol[]>([])
  const [form, setForm] = useState<RolForm>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof RolForm, string>>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [updateForm, setUpdateForm] = useState({ id: '', descripcion: '' })
  const [editId, setEditId] = useState('')
  const [editForm, setEditForm] = useState({ nombre: '', descripcion: '', status: '1' })
  const [deleteId, setDeleteId] = useState('')

  async function refreshRoles() {
    try {
      setApiError(null)
      const data = await hrApi.getRoles()
      setRoles(data)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al cargar roles.')
    }
  }

  useEffect(() => {
    let cancelled = false

    hrApi
      .getRoles()
      .then((data) => {
        if (!cancelled) setRoles(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setApiError(err instanceof Error ? err.message : 'Error al cargar roles.')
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
    const nextErrors: Partial<Record<keyof RolForm, string>> = {}

    if (!form.nombre.trim()) {
      nextErrors.nombre = 'El nombre del rol es requerido.'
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
      await hrApi.createRol({
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim(),
        usuario: DEFAULT_USER,
      })
      setForm(initialForm)
      setErrors({})
      await refreshRoles()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al guardar el rol.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdateDescripcion(e: FormEvent) {
    e.preventDefault()
    if (!updateForm.id || !updateForm.descripcion.trim()) {
      setApiError('Complete ID y nueva descripción para actualizar.')
      return
    }
    try {
      setApiError(null)
      await hrApi.updateRolDescripcion(Number(updateForm.id), {
        descripcion: updateForm.descripcion.trim(),
        usuario: DEFAULT_USER,
      })
      setUpdateForm({ id: '', descripcion: '' })
      await refreshRoles()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar descripción.')
    }
  }

  function handleSelectEditRol(selectedId: string) {
    setEditId(selectedId)
    if (!selectedId) {
      setEditForm({ nombre: '', descripcion: '', status: '1' })
      return
    }
    const rol = roles.find((item) => getEntityId(item, 'rol_id') === selectedId)
    if (!rol) return

    const raw = rol as unknown as Record<string, unknown>
    const statusVal = raw.status === false || raw.status === 0 ? '0' : '1'
    setEditForm({
      nombre: rol.nombre || '',
      descripcion: rol.descripcion || '',
      status: statusVal,
    })
  }

  async function handleUpdateRol(e: FormEvent) {
    e.preventDefault()
    if (!editId) {
      setApiError('Seleccione un rol para editar.')
      return
    }
    if (!editForm.nombre.trim() || !editForm.descripcion.trim()) {
      setApiError('Complete nombre y descripción para actualizar el rol.')
      return
    }
    try {
      setApiError(null)
      await hrApi.updateRol(Number(editId), {
        nombre: editForm.nombre.trim(),
        descripcion: editForm.descripcion.trim(),
        usuario: DEFAULT_USER,
        status: Number(editForm.status),
      })
      setEditId('')
      setEditForm({ nombre: '', descripcion: '', status: '1' })
      await refreshRoles()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar el rol.')
    }
  }

  async function handleDeleteRol(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteRol(Number(deleteId))
      setDeleteId('')
      await refreshRoles()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar rol.')
    }
  }

  const tableData = useMemo(
    () =>
      roles.map((rol) => ({
        id: getEntityId(rol, 'rol_id'),
        nombre: rol.nombre,
        descripcion: rol.descripcion,
        modificadoEn: formatDate(rol.modificadoEn),
      })),
    [roles],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Nombre', data: 'nombre' },
      { title: 'Descripción', data: 'descripcion' },
      { title: 'Modificado En', data: 'modificadoEn' },
    ],
    [],
  )

  return (
    <PageShell title="Roles" subtitle="Create and manage system access roles.">
      <div className="space-y-6">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Rol</h2>

          <div className="grid gap-4">
            <FormField id="rol-nombre" label="Nombre" required error={errors.nombre}>
              <input
                id="rol-nombre"
                type="text"
                placeholder="Ej. Administrador"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="rol-descripcion"
              label="Descripción"
              required
              error={errors.descripcion}
            >
              <textarea
                id="rol-descripcion"
                rows={2}
                placeholder="Ej. Acceso total al sistema y configuracion general"
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className={inputClassName}
              />
            </FormField>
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
              {submitting ? 'Guardando...' : 'Guardar Rol'}
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdateDescripcion}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="rol-upd-id" label="ID">
                <input
                  id="rol-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="flex-1">
              <FormField id="rol-upd-desc" label="Nueva Descripción">
                <input
                  id="rol-upd-desc"
                  type="text"
                  placeholder="Ej. Acceso administrativo"
                  value={updateForm.descripcion}
                  onChange={(e) => setUpdateForm({ ...updateForm, descripcion: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Descripción
            </button>
          </form>

          <form
            onSubmit={handleDeleteRol}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="rol-del-id" label="Eliminar Rol (ID)">
                <input
                  id="rol-del-id"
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

        <form
          onSubmit={handleUpdateRol}
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Editar Rol</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="edit-rol-select" label="Rol a Editar" required>
              <select
                id="edit-rol-select"
                value={editId}
                onChange={(e) => handleSelectEditRol(e.target.value)}
                className={inputClassName}
              >
                <option value="">Seleccione un rol</option>
                {roles.map((rol, index) => {
                  const id = getEntityId(rol, 'rol_id')
                  return (
                    <option key={id || `edit-rol-${index}`} value={id}>
                      #{id} - {rol.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="edit-rol-nombre" label="Nombre" required>
              <input
                id="edit-rol-nombre"
                type="text"
                value={editForm.nombre}
                onChange={(e) => setEditForm((prev) => ({ ...prev, nombre: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-rol-status" label="Estado">
              <select
                id="edit-rol-status"
                value={editForm.status}
                onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value }))}
                className={inputClassName}
              >
                <option value="1">Activo (1)</option>
                <option value="0">Inactivo (0)</option>
              </select>
            </FormField>

            <div className="sm:col-span-2 lg:col-span-3">
              <FormField id="edit-rol-desc" label="Descripción" required>
                <textarea
                  id="edit-rol-desc"
                  rows={2}
                  value={editForm.descripcion}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, descripcion: e.target.value }))
                  }
                  className={inputClassName}
                />
              </FormField>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Rol
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-lg border border-blue-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-6 py-3">
            <h2 className="text-sm font-semibold text-blue-950">Roles Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {roles.length}
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando roles...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay roles registrados todavía."
              itemLabel="roles"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
