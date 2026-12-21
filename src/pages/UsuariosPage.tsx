import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Empleado, Rol, UsuarioSistema } from '../types/hr'

const DEFAULT_USER = 'admin'

export function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [roles, setRoles] = useState<Rol[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const [form, setForm] = useState({
    empleado_id: '',
    rol_id: '',
    password_hash: '',
    mfa_activo: false,
    bloqueado: false,
  })
  const [updateForm, setUpdateForm] = useState({ id: '', bloqueado: false })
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
    () => new Map(empleados.map((e) => [e.id, getEmpleadoNombre(e)])),
    [empleados],
  )
  const rolMap = useMemo(() => new Map(roles.map((r) => [r.id, r.nombre])), [roles])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!form.empleado_id || !form.rol_id || !form.password_hash.trim()) {
      setApiError('Seleccione empleado, rol y contraseña.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createUsuario({
        empleado_id: Number(form.empleado_id),
        rol_id: Number(form.rol_id),
        password_hash: form.password_hash.trim(),
        mfa_activo: form.mfa_activo,
        bloqueado: form.bloqueado,
        usuario: DEFAULT_USER,
      })
      setForm({
        empleado_id: '',
        rol_id: '',
        password_hash: '',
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
      usuarios.map((u) => ({
        id: u.id,
        empleado: empleadoMap.get(u.empleado_id) ?? `#${u.empleado_id}`,
        rol: rolMap.get(u.rol_id) ?? `#${u.rol_id}`,
        mfa: u.mfa_activo ? 'Sí' : 'No',
        bloqueado: u.bloqueado ? 'Bloqueado' : 'Activo',
      })),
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
                {empleados.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {getEmpleadoNombre(emp)}
                  </option>
                ))}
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
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="usr-pass" label="Password / Hash" required>
              <input
                id="usr-pass"
                type="password"
                value={form.password_hash}
                onChange={(e) => setForm({ ...form, password_hash: e.target.value })}
                className={inputClassName}
              />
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
