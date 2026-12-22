import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Asistencia, Empleado } from '../types/hr'

const DEFAULT_USER = 'admin'

export function AsistenciasPage() {
  const [asistencias, setAsistencias] = useState<Asistencia[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const [form, setForm] = useState({
    empleado_id: '',
    fecha: '',
    hora_entrada_real: '08:00',
    hora_salida_real: '17:00',
    minutos_retraso: '0',
    horas_extra: '0',
    estado: 'Presente',
  })

  const [updateForm, setUpdateForm] = useState({
    id: '',
    hora_salida_real: '18:00',
    horas_extra: '1',
  })
  const [deleteId, setDeleteId] = useState('')

  async function refresh() {
    setAsistencias(await hrApi.getAsistencias())
  }

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([hrApi.getAsistencias(), hrApi.getEmpleados()])
      .then(([asistRes, empRes]) => {
        if (cancelled) return
        if (asistRes.status === 'fulfilled') setAsistencias(asistRes.value)
        if (empRes.status === 'fulfilled') setEmpleados(empRes.value)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const empleadoMap = useMemo(
    () => new Map(empleados.map((emp) => [getEntityId(emp, 'empleado_id'), getEmpleadoNombre(emp)])),
    [empleados],
  )

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!form.empleado_id || !form.fecha) {
      setApiError('Seleccione un empleado y una fecha.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createAsistencia({
        empleado_id: Number(form.empleado_id),
        fecha: form.fecha,
        hora_entrada_real: form.hora_entrada_real,
        hora_salida_real: form.hora_salida_real || null,
        minutos_retraso: Number(form.minutos_retraso),
        horas_extra: Number(form.horas_extra),
        estado: form.estado,
        usuario: DEFAULT_USER,
      })
      setForm({
        empleado_id: '',
        fecha: '',
        hora_entrada_real: '08:00',
        hora_salida_real: '17:00',
        minutos_retraso: '0',
        horas_extra: '0',
        estado: 'Presente',
      })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al registrar asistencia.')
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault()
    if (!updateForm.id) return
    try {
      setApiError(null)
      await hrApi.updateAsistenciaSalida(Number(updateForm.id), {
        hora_salida_real: updateForm.hora_salida_real,
        horas_extra: Number(updateForm.horas_extra),
        usuario: DEFAULT_USER,
      })
      setUpdateForm({ id: '', hora_salida_real: '18:00', horas_extra: '1' })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar salida.')
    }
  }

  async function handleDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteAsistencia(Number(deleteId))
      setDeleteId('')
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar asistencia.')
    }
  }

  const tableData = useMemo(
    () =>
      asistencias.map((a) => ({
        id: a.id,
        empleado: empleadoMap.get(String(a.empleado_id)) ?? `Empleado #${a.empleado_id}`,
        fecha: String(a.fecha).slice(0, 10),
        entrada: a.hora_entrada_real,
        salida: a.hora_salida_real ?? '-',
        retraso: a.minutos_retraso,
        extra: a.horas_extra,
        estado: a.estado,
      })),
    [asistencias, empleadoMap],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Empleado', data: 'empleado' },
      { title: 'Fecha', data: 'fecha' },
      { title: 'Entrada', data: 'entrada' },
      { title: 'Salida', data: 'salida' },
      { title: 'Retraso (min)', data: 'retraso' },
      { title: 'Horas Extra', data: 'extra' },
      { title: 'Estado', data: 'estado' },
    ],
    [],
  )

  return (
    <PageShell title="Asistencias" subtitle="Record and manage employee daily attendance.">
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
          <h2 className="mb-4 text-base font-semibold text-blue-950">Registrar Asistencia</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField id="asist-emp" label="Empleado" required>
              <select
                id="asist-emp"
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

            <FormField id="asist-fecha" label="Fecha" required>
              <input
                id="asist-fecha"
                type="date"
                value={form.fecha}
                onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="asist-entrada" label="Hora Entrada">
              <input
                id="asist-entrada"
                type="time"
                value={form.hora_entrada_real}
                onChange={(e) => setForm({ ...form, hora_entrada_real: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="asist-salida" label="Hora Salida">
              <input
                id="asist-salida"
                type="time"
                value={form.hora_salida_real}
                onChange={(e) => setForm({ ...form, hora_salida_real: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="asist-retraso" label="Minutos Retraso">
              <input
                id="asist-retraso"
                type="number"
                min={0}
                value={form.minutos_retraso}
                onChange={(e) => setForm({ ...form, minutos_retraso: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="asist-extra" label="Horas Extra">
              <input
                id="asist-extra"
                type="number"
                min={0}
                step="0.5"
                value={form.horas_extra}
                onChange={(e) => setForm({ ...form, horas_extra: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="asist-estado" label="Estado">
              <select
                id="asist-estado"
                value={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.value })}
                className={inputClassName}
              >
                <option value="Presente">Presente</option>
                <option value="Falta">Falta</option>
                <option value="Justificado">Justificado</option>
                <option value="Descanso">Descanso</option>
              </select>
            </FormField>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Guardar Asistencia
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdate}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="asist-upd-id" label="ID">
                <input
                  id="asist-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="w-28">
              <FormField id="asist-upd-sal" label="Nueva Salida">
                <input
                  id="asist-upd-sal"
                  type="time"
                  value={updateForm.hora_salida_real}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, hora_salida_real: e.target.value })
                  }
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="w-28">
              <FormField id="asist-upd-ext" label="Horas Extra">
                <input
                  id="asist-upd-ext"
                  type="number"
                  min={0}
                  step="0.5"
                  value={updateForm.horas_extra}
                  onChange={(e) => setUpdateForm({ ...updateForm, horas_extra: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Salida
            </button>
          </form>

          <form
            onSubmit={handleDelete}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="asist-del-id" label="Eliminar Asistencia (ID)">
                <input
                  id="asist-del-id"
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
            <h2 className="text-sm font-semibold text-blue-950">Asistencias Registradas</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {asistencias.length}
            </span>
          </div>
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando asistencias...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay asistencias registradas."
              itemLabel="asistencias"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
