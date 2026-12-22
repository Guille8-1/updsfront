import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Empleado, TurnoHorario } from '../types/hr'

const DEFAULT_USER = 'admin'

export function TurnosPage() {
  const [turnos, setTurnos] = useState<TurnoHorario[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const [form, setForm] = useState({
    nombre: '',
    hora_entrada: '08:00',
    hora_salida: '17:00',
    minutos_tolerancia: '15',
    dias_laborales: 'Lunes a Viernes',
    empleado_id: '',
  })

  const [updateForm, setUpdateForm] = useState({
    id: '',
    hora_entrada: '08:30',
    hora_salida: '17:30',
    minutos_tolerancia: '10',
  })
  const [deleteId, setDeleteId] = useState('')

  async function refreshTurnos() {
    const data = await hrApi.getTurnos()
    setTurnos(data)
  }

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([hrApi.getTurnos(), hrApi.getEmpleados()])
      .then(([turnosRes, empRes]) => {
        if (cancelled) return
        if (turnosRes.status === 'fulfilled') setTurnos(turnosRes.value)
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
    if (!form.nombre.trim() || !form.empleado_id) {
      setApiError('Ingrese el nombre del turno y seleccione un empleado.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createTurno({
        nombre: form.nombre.trim(),
        hora_entrada: form.hora_entrada,
        hora_salida: form.hora_salida,
        minutos_tolerancia: Number(form.minutos_tolerancia),
        dias_laborales: form.dias_laborales.trim(),
        empleado_id: Number(form.empleado_id),
        usuario: DEFAULT_USER,
      })
      setForm({
        nombre: '',
        hora_entrada: '08:00',
        hora_salida: '17:00',
        minutos_tolerancia: '15',
        dias_laborales: 'Lunes a Viernes',
        empleado_id: '',
      })
      await refreshTurnos()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al guardar turno.')
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault()
    if (!updateForm.id) return
    try {
      setApiError(null)
      await hrApi.updateTurnoHorario(Number(updateForm.id), {
        hora_entrada: updateForm.hora_entrada,
        hora_salida: updateForm.hora_salida,
        minutos_tolerancia: Number(updateForm.minutos_tolerancia),
        usuario: DEFAULT_USER,
      })
      setUpdateForm({ id: '', hora_entrada: '08:30', hora_salida: '17:30', minutos_tolerancia: '10' })
      await refreshTurnos()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar horario.')
    }
  }

  async function handleDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteTurno(Number(deleteId))
      setDeleteId('')
      await refreshTurnos()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar turno.')
    }
  }

  const tableData = useMemo(
    () =>
      turnos.map((t) => ({
        id: t.id,
        nombre: t.nombre,
        empleado: empleadoMap.get(String(t.empleado_id)) ?? `Empleado #${t.empleado_id}`,
        hora_entrada: t.hora_entrada,
        hora_salida: t.hora_salida,
        minutos_tolerancia: t.minutos_tolerancia,
        dias_laborales: t.dias_laborales,
      })),
    [turnos, empleadoMap],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Turno', data: 'nombre' },
      { title: 'Empleado Asignado', data: 'empleado' },
      { title: 'Entrada', data: 'hora_entrada' },
      { title: 'Salida', data: 'hora_salida' },
      { title: 'Tolerancia (min)', data: 'minutos_tolerancia' },
      { title: 'Días Laborales', data: 'dias_laborales' },
    ],
    [],
  )

  return (
    <PageShell title="Turnos y Horarios" subtitle="Create shifts and assign them to employees.">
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
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Turno</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="turno-nombre" label="Nombre del Turno" required>
              <input
                id="turno-nombre"
                type="text"
                placeholder="Ej. Turno Mañana"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="turno-emp" label="Asignar a Empleado" required>
              <select
                id="turno-emp"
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

            <FormField id="turno-dias" label="Días Laborales">
              <input
                id="turno-dias"
                type="text"
                value={form.dias_laborales}
                onChange={(e) => setForm({ ...form, dias_laborales: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="turno-entrada" label="Hora Entrada">
              <input
                id="turno-entrada"
                type="time"
                value={form.hora_entrada}
                onChange={(e) => setForm({ ...form, hora_entrada: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="turno-salida" label="Hora Salida">
              <input
                id="turno-salida"
                type="time"
                value={form.hora_salida}
                onChange={(e) => setForm({ ...form, hora_salida: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="turno-tolerancia" label="Minutos Tolerancia">
              <input
                id="turno-tolerancia"
                type="number"
                min={0}
                value={form.minutos_tolerancia}
                onChange={(e) => setForm({ ...form, minutos_tolerancia: e.target.value })}
                className={inputClassName}
              />
            </FormField>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Guardar Turno
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdate}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="turno-upd-id" label="ID">
                <input
                  id="turno-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="w-28">
              <FormField id="turno-upd-ent" label="Entrada">
                <input
                  id="turno-upd-ent"
                  type="time"
                  value={updateForm.hora_entrada}
                  onChange={(e) => setUpdateForm({ ...updateForm, hora_entrada: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="w-28">
              <FormField id="turno-upd-sal" label="Salida">
                <input
                  id="turno-upd-sal"
                  type="time"
                  value={updateForm.hora_salida}
                  onChange={(e) => setUpdateForm({ ...updateForm, hora_salida: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="w-24">
              <FormField id="turno-upd-tol" label="Tolerancia">
                <input
                  id="turno-upd-tol"
                  type="number"
                  min={0}
                  value={updateForm.minutos_tolerancia}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, minutos_tolerancia: e.target.value })
                  }
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Horario
            </button>
          </form>

          <form
            onSubmit={handleDelete}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="turno-del-id" label="Eliminar Turno (ID)">
                <input
                  id="turno-del-id"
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
            <h2 className="text-sm font-semibold text-blue-950">Turnos Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {turnos.length}
            </span>
          </div>
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando turnos...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay turnos registrados."
              itemLabel="turnos"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
