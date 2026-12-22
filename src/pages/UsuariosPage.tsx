import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Empleado, Rol, UsuarioSistema } from '../types/hr'

const DEFAULT_USER = 'admin'
const DEFAULT_PASSWORD_HASH = '$2a$12$demoHashRrhh0000000000000'

export function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [roles, setRoles] = useState<Rol[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const [form, setForm] = useState({
    empleado_id: '',
    rol_id: '',
    mfa_activo: false,
    bloqueado: false,
  })
  const [updateForm, setUpdateForm] = useState({ id: '', bloqueado: false })
  const [editId, setEditId] = useState('')
  const [editForm, setEditForm] = useState({
    empleado_id: '',
    rol_id: '',
    mfa_activo: false,
    bloqueado: false,
    status: true,
  })
  const [deleteId, setDeleteId] = useState('')

  async function refresh() {
    setUsuarios(await hrApi.getUsuarios())
  }

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([hrApi.getUsuarios(), hrApi.getEmpleados(), hrApi.getRoles()])
      .then(([usrRes, empRes, rolRes]) => {
        if (cancelled) return
        if (usrRes.status === 'fulfilled') setUsuarios(usrRes.value)
        if (empRes.status === 'fulfilled') setEmpleados(empRes.value)
        if (rolRes.status === 'fulfilled') setRoles(rolRes.value)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const empleadoMap = useMemo(
    () => new Map(empleados.map((e) => [getEntityId(e, 'empleado_id'), getEmpleadoNombre(e)])),
    [empleados],
  )
  const rolMap = useMemo(
    () => new Map(roles.map((r) => [getEntityId(r, 'rol_id'), r.nombre])),
    [roles],
  )

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!form.empleado_id || !form.rol_id) {
      setApiError('Seleccione un empleado y un rol.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createUsuario({
        empleado_id: Number(form.empleado_id),
        rol_id: Number(form.rol_id),
        password_hash: DEFAULT_PASSWORD_HASH,
        mfa_activo: form.mfa_activo,
        bloqueado: form.bloqueado,
        usuario: DEFAULT_USER,
      })
      setForm({
        empleado_id: '',
        rol_id: '',
        mfa_activo: false,
        bloqueado: false,
      })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al registrar usuario.')
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault()
    if (!updateForm.id) return
    try {
      setApiError(null)
      await hrApi.updateUsuarioBloqueo(Number(updateForm.id), {
        bloqueado: updateForm.bloqueado,
        usuario: DEFAULT_USER,
      })
      setUpdateForm({ id: '', bloqueado: false })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar bloqueo.')
    }
  }

  function handleSelectEditUsuario(selectedId: string) {
    setEditId(selectedId)
    if (!selectedId) {
      setEditForm({
        empleado_id: '',
        rol_id: '',
        mfa_activo: false,
        bloqueado: false,
        status: true,
      })
      return
    }
    const usr = usuarios.find((item) => getEntityId(item, 'usuario_id') === selectedId)
    if (!usr) return

    const raw = usr as unknown as Record<string, unknown>
    setEditForm({
      empleado_id: usr.empleado_id ? String(usr.empleado_id) : '',
      rol_id: usr.rol_id ? String(usr.rol_id) : '',
      mfa_activo: Boolean(usr.mfa_activo),
      bloqueado: Boolean(usr.bloqueado),
      status: raw.status === undefined ? true : Boolean(raw.status),
    })
  }

  async function handleUpdateUsuario(e: FormEvent) {
    e.preventDefault()
    if (!editId || !editForm.empleado_id || !editForm.rol_id) {
      setApiError('Seleccione un usuario, un empleado y un rol para actualizar.')
      return
    }
    try {
      setApiError(null)
      await hrApi.updateUsuario(Number(editId), {
        empleado_id: Number(editForm.empleado_id),
        rol_id: Number(editForm.rol_id),
        password_hash: DEFAULT_PASSWORD_HASH,
        mfa_activo: editForm.mfa_activo,
        bloqueado: editForm.bloqueado,
        usuario: DEFAULT_USER,
        status: editForm.status,
      })
      setEditId('')
      setEditForm({
        empleado_id: '',
        rol_id: '',
        mfa_activo: false,
        bloqueado: false,
        status: true,
      })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar usuario.')
    }
  }

  async function handleDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteUsuario(Number(deleteId))
      setDeleteId('')
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar usuario.')
    }
  }

  const tableData = useMemo(
    () =>
      usuarios.map((u) => {
        const raw = u as unknown as Record<string, unknown>
        return {
          id: getEntityId(u, 'usuario_id'),
          empleado:
            empleadoMap.get(String(u.empleado_id)) ??
            (raw.empleado_nombre ? String(raw.empleado_nombre) : `#${u.empleado_id}`),
          rol:
            rolMap.get(String(u.rol_id)) ??
            (raw.rol_nombre ? String(raw.rol_nombre) : `#${u.rol_id}`),
          mfa: u.mfa_activo ? 'Sí' : 'No',
          bloqueado: u.bloqueado ? 'Bloqueado' : 'Activo',
        }
      }),
    [usuarios, empleadoMap, rolMap],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Empleado', data: 'empleado' },
      { title: 'Rol', data: 'rol' },
      { title: 'MFA', data: 'mfa' },
      { title: 'Estado', data: 'bloqueado' },
    ],
    [],
  )

  return (
    <PageShell title="Usuarios del Sistema" subtitle="Manage system user accounts, roles, and lock status.">
      <div className="space-y-6">
        {apiError && (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {apiError}
          </p>
        )}

        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Usuario</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="usr-emp" label="Empleado" required>
              <select
                id="usr-emp"
                value={form.empleado_id}
                onChange={(e) => setForm({ ...form, empleado_id: e.target.value })}
                className={inputClassName}
              >
                <option value="">Seleccione un empleado</option>
                {empleados.map((emp) => {
                  const empId = getEntityId(emp, 'empleado_id')
                  return (
                    <option key={empId} value={empId}>
                      {getEmpleadoNombre(emp)}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="usr-rol" label="Rol" required>
              <select
                id="usr-rol"
                value={form.rol_id}
                onChange={(e) => setForm({ ...form, rol_id: e.target.value })}
                className={inputClassName}
              >
                <option value="">Seleccione un rol</option>
                {roles.map((r) => {
                  const rolId = getEntityId(r, 'rol_id')
                  return (
                    <option key={rolId} value={rolId}>
                      {r.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="usr-mfa" label="MFA Activo">
              <select
                id="usr-mfa"
                value={form.mfa_activo ? '1' : '0'}
                onChange={(e) => setForm({ ...form, mfa_activo: e.target.value === '1' })}
                className={inputClassName}
              >
                <option value="0">No</option>
                <option value="1">Sí</option>
              </select>
            </FormField>

            <FormField id="usr-bloq" label="Bloqueado">
              <select
                id="usr-bloq"
                value={form.bloqueado ? '1' : '0'}
                onChange={(e) => setForm({ ...form, bloqueado: e.target.value === '1' })}
                className={inputClassName}
              >
                <option value="0">No</option>
                <option value="1">Sí</option>
              </select>
            </FormField>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Guardar Usuario
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdate}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="usr-upd-id" label="ID">
                <input
                  id="usr-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="flex-1">
              <FormField id="usr-upd-bloq" label="Estado de Bloqueo">
                <select
                  id="usr-upd-bloq"
                  value={updateForm.bloqueado ? '1' : '0'}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, bloqueado: e.target.value === '1' })
                  }
                  className={inputClassName}
                >
                  <option value="0">Desbloqueado</option>
                  <option value="1">Bloqueado</option>
                </select>
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Bloqueo
            </button>
          </form>

          <form
            onSubmit={handleDelete}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="usr-del-id" label="Eliminar Usuario (ID)">
                <input
                  id="usr-del-id"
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
          onSubmit={handleUpdateUsuario}
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Editar Usuario / Rol</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="edit-usr-select" label="Usuario a Editar" required>
              <select
                id="edit-usr-select"
                value={editId}
                onChange={(e) => handleSelectEditUsuario(e.target.value)}
                className={inputClassName}
              >
                <option value="">Seleccione un usuario</option>
                {usuarios.map((u, index) => {
                  const id = getEntityId(u, 'usuario_id')
                  const empLabel = empleadoMap.get(String(u.empleado_id)) ?? `#${u.empleado_id}`
                  const rolLabel = rolMap.get(String(u.rol_id)) ?? `#${u.rol_id}`
                  return (
                    <option key={id || `edit-usr-${index}`} value={id}>
                      #{id} - {empLabel} ({rolLabel})
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="edit-usr-emp" label="Empleado" required>
              <select
                id="edit-usr-emp"
                value={editForm.empleado_id}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, empleado_id: e.target.value }))
                }
                className={inputClassName}
              >
                <option value="">Seleccione un empleado</option>
                {empleados.map((emp, index) => {
                  const empId = getEntityId(emp, 'empleado_id')
                  return (
                    <option key={empId || `edit-usr-emp-${index}`} value={empId}>
                      {getEmpleadoNombre(emp)}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="edit-usr-rol" label="Nuevo Rol" required>
              <select
                id="edit-usr-rol"
                value={editForm.rol_id}
                onChange={(e) => setEditForm((prev) => ({ ...prev, rol_id: e.target.value }))}
                className={inputClassName}
              >
                <option value="">Seleccione un rol</option>
                {roles.map((r, index) => {
                  const rolId = getEntityId(r, 'rol_id')
                  return (
                    <option key={rolId || `edit-usr-rol-${index}`} value={rolId}>
                      {r.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="edit-usr-mfa" label="MFA Activo">
              <select
                id="edit-usr-mfa"
                value={editForm.mfa_activo ? '1' : '0'}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, mfa_activo: e.target.value === '1' }))
                }
                className={inputClassName}
              >
                <option value="0">No</option>
                <option value="1">Sí</option>
              </select>
            </FormField>

            <FormField id="edit-usr-bloq" label="Bloqueado">
              <select
                id="edit-usr-bloq"
                value={editForm.bloqueado ? '1' : '0'}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, bloqueado: e.target.value === '1' }))
                }
                className={inputClassName}
              >
                <option value="0">No</option>
                <option value="1">Sí</option>
              </select>
            </FormField>

            <FormField id="edit-usr-status" label="Estado">
              <select
                id="edit-usr-status"
                value={editForm.status ? '1' : '0'}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, status: e.target.value === '1' }))
                }
                className={inputClassName}
              >
                <option value="1">Activo (1)</option>
                <option value="0">Inactivo (0)</option>
              </select>
            </FormField>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Usuario
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-lg border border-blue-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-6 py-3">
            <h2 className="text-sm font-semibold text-blue-950">Usuarios Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {usuarios.length}
            </span>
          </div>
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando usuarios...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay usuarios registrados."
              itemLabel="usuarios"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
