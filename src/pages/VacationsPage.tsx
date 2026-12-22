import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Empleado, SaldoVacacion, SolicitudAusencia } from '../types/hr'

const DEFAULT_USER = 'admin'

export function VacationsPage() {
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [saldos, setSaldos] = useState<SaldoVacacion[]>([])
  const [solicitudes, setSolicitudes] = useState<SolicitudAusencia[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  // Saldo form
  const [saldoForm, setSaldoForm] = useState({
    empleado_id: '',
    anio_periodo: String(new Date().getFullYear()),
    dias_ganados: '15',
    dias_tomados: '0',
  })
  const [saldoUpdate, setSaldoUpdate] = useState({ id: '', dias_tomados: '' })
  const [saldoDeleteId, setSaldoDeleteId] = useState('')

  // Solicitud de ausencia / vacación form
  const [solForm, setSolForm] = useState({
    empleado_id: '',
    tipo_ausencia: 'Vacacion',
    fecha_inicio: '',
    fecha_fin: '',
    dias_totales: '1',
    estado: 'Pendiente',
  })
  const [solErrors, setSolErrors] = useState<{
    empleado_id?: string
    fecha_inicio?: string
    fecha_fin?: string
  }>({})
  const [solUpdate, setSolUpdate] = useState({ id: '', estado: 'Aprobado' })
  const [solDeleteId, setSolDeleteId] = useState('')

  async function refreshAll() {
    const [saldosRes, solRes] = await Promise.allSettled([
      hrApi.getSaldosVacaciones(),
      hrApi.getSolicitudesAusencias(),
    ])
    if (saldosRes.status === 'fulfilled') setSaldos(saldosRes.value)
    if (solRes.status === 'fulfilled') setSolicitudes(solRes.value)
  }

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([
      hrApi.getEmpleados(),
      hrApi.getSaldosVacaciones(),
      hrApi.getSolicitudesAusencias(),
    ])
      .then(([empRes, saldosRes, solRes]) => {
        if (cancelled) return
        if (empRes.status === 'fulfilled') setEmpleados(empRes.value)
        if (saldosRes.status === 'fulfilled') setSaldos(saldosRes.value)
        if (solRes.status === 'fulfilled') setSolicitudes(solRes.value)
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

  async function handleCreateSaldo(e: FormEvent) {
    e.preventDefault()
    if (!saldoForm.empleado_id) {
      setApiError('Seleccione un empleado para crear el saldo de vacaciones.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createSaldoVacacion({
        empleado_id: Number(saldoForm.empleado_id),
        anio_periodo: Number(saldoForm.anio_periodo),
        dias_ganados: Number(saldoForm.dias_ganados),
        dias_tomados: Number(saldoForm.dias_tomados),
        usuario: DEFAULT_USER,
      })
      setSaldoForm({
        empleado_id: '',
        anio_periodo: String(new Date().getFullYear()),
        dias_ganados: '15',
        dias_tomados: '0',
      })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al guardar saldo.')
    }
  }

  async function handleUpdateSaldo(e: FormEvent) {
    e.preventDefault()
    if (!saldoUpdate.id || saldoUpdate.dias_tomados === '') return
    try {
      setApiError(null)
      await hrApi.updateSaldoVacacionDias(Number(saldoUpdate.id), {
        dias_tomados: Number(saldoUpdate.dias_tomados),
        usuario: DEFAULT_USER,
      })
      setSaldoUpdate({ id: '', dias_tomados: '' })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar días tomados.')
    }
  }

  async function handleDeleteSaldo(e: FormEvent) {
    e.preventDefault()
    if (!saldoDeleteId) return
    try {
      setApiError(null)
      await hrApi.deleteSaldoVacacion(Number(saldoDeleteId))
      setSaldoDeleteId('')
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar saldo.')
    }
  }

  function updateSolDates(field: 'fecha_inicio' | 'fecha_fin', value: string) {
    setSolForm((prev) => {
      const next = { ...prev, [field]: value }
      if (next.fecha_inicio && next.fecha_fin) {
        const start = new Date(`${next.fecha_inicio}T00:00:00`)
        const end = new Date(`${next.fecha_fin}T00:00:00`)
        const diffDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
        if (diffDays > 0) {
          next.dias_totales = String(diffDays)
        }
      }
      return next
    })
    setSolErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  async function handleCreateSolicitud(e: FormEvent) {
    e.preventDefault()

    const nextErrors: { empleado_id?: string; fecha_inicio?: string; fecha_fin?: string } = {}
    if (!solForm.empleado_id) {
      nextErrors.empleado_id = 'Seleccione un empleado.'
    }
    if (!solForm.fecha_inicio) {
      nextErrors.fecha_inicio = 'Seleccione la fecha de inicio.'
    }
    if (!solForm.fecha_fin) {
      nextErrors.fecha_fin = 'Seleccione la fecha de fin.'
    } else if (solForm.fecha_inicio && solForm.fecha_fin < solForm.fecha_inicio) {
      nextErrors.fecha_fin = 'La fecha de fin no puede ser anterior a la fecha de inicio.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setSolErrors(nextErrors)
      return
    }

    try {
      setApiError(null)
      setSolErrors({})
      await hrApi.createSolicitudAusencia({
        empleado_id: Number(solForm.empleado_id),
        tipo_ausencia: solForm.tipo_ausencia,
        fecha_inicio: solForm.fecha_inicio,
        fecha_fin: solForm.fecha_fin,
        dias_totales: Number(solForm.dias_totales),
        estado: solForm.estado,
        usuario: DEFAULT_USER,
      })
      setSolForm({
        empleado_id: '',
        tipo_ausencia: 'Vacacion',
        fecha_inicio: '',
        fecha_fin: '',
        dias_totales: '1',
        estado: 'Pendiente',
      })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al registrar solicitud.')
    }
  }

  async function handleUpdateSolicitud(e: FormEvent) {
    e.preventDefault()
    if (!solUpdate.id) return
    try {
      setApiError(null)
      await hrApi.updateSolicitudAusenciaEstado(Number(solUpdate.id), {
        estado: solUpdate.estado,
        usuario: DEFAULT_USER,
      })
      setSolUpdate({ id: '', estado: 'Aprobado' })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar estado.')
    }
  }

  async function handleDeleteSolicitud(e: FormEvent) {
    e.preventDefault()
    if (!solDeleteId) return
    try {
      setApiError(null)
      await hrApi.deleteSolicitudAusencia(Number(solDeleteId))
      setSolDeleteId('')
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar solicitud.')
    }
  }

  const saldosData = useMemo(
    () =>
      saldos.map((s) => ({
        id: s.id,
        empleado: empleadoMap.get(String(s.empleado_id)) ?? `Empleado #${s.empleado_id}`,
        anio_periodo: s.anio_periodo,
        dias_ganados: s.dias_ganados,
        dias_tomados: s.dias_tomados,
        dias_disponibles: s.dias_disponibles ?? Number(s.dias_ganados) - Number(s.dias_tomados),
      })),
    [saldos, empleadoMap],
  )

  const saldosColumns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Empleado', data: 'empleado' },
      { title: 'Año', data: 'anio_periodo' },
      { title: 'Días Ganados', data: 'dias_ganados' },
      { title: 'Días Tomados', data: 'dias_tomados' },
      { title: 'Disponibles', data: 'dias_disponibles' },
    ],
    [],
  )

  const solicitudesData = useMemo(
    () =>
      solicitudes.map((sol) => ({
        id: sol.id,
        empleado: empleadoMap.get(String(sol.empleado_id)) ?? `Empleado #${sol.empleado_id}`,
        tipo_ausencia: sol.tipo_ausencia,
        fecha_inicio: String(sol.fecha_inicio).slice(0, 10),
        fecha_fin: String(sol.fecha_fin).slice(0, 10),
        dias_totales: sol.dias_totales,
        estado: sol.estado,
      })),
    [solicitudes, empleadoMap],
  )

  const solicitudesColumns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Empleado', data: 'empleado' },
      { title: 'Tipo', data: 'tipo_ausencia' },
      { title: 'Inicio', data: 'fecha_inicio' },
      { title: 'Fin', data: 'fecha_fin' },
      { title: 'Días', data: 'dias_totales' },
      { title: 'Estado', data: 'estado' },
    ],
    [],
  )
  console.log(solForm)
  return (
    <PageShell
      title="Vacaciones y Ausencias"
      subtitle="Manage vacation balances (SaldosVacaciones) and vacation/leave requests (SolicitudesAusencias)."
    >
      <div className="space-y-8">
        {apiError && (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {apiError}
          </p>
        )}

        {/* Section 1: Solicitudes de Vacaciones / Ausencias */}
        <section className="space-y-4">
          <form
            onSubmit={handleCreateSolicitud}
            noValidate
            className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
          >
            <h2 className="mb-4 text-base font-semibold text-blue-950">
              Nueva Solicitud de Vacaciones / Ausencia
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField id="sol-emp" label="Empleado" required error={solErrors.empleado_id}>
                <select
                  id="sol-emp"
                  value={solForm.empleado_id}
                  onChange={(e) => {
                    const value = e.target.value
                    setSolForm((prev) => ({ ...prev, empleado_id: value }))
                    setSolErrors((prev) => ({ ...prev, empleado_id: undefined }))
                  }}
                  className={inputClassName}
                >
                  <option value="">Seleccione un empleado</option>
                  {empleados.map((emp, index) => {
                    const empId = getEntityId(emp, 'empleado_id')
                    return (
                      <option key={empId || `emp-${index}`} value={empId}>
                        {getEmpleadoNombre(emp)}
                      </option>
                    )
                  })}
                </select>
              </FormField>

              <FormField id="sol-tipo" label="Tipo de Ausencia">
                <select
                  id="sol-tipo"
                  value={solForm.tipo_ausencia}
                  onChange={(e) => {
                    const value = e.target.value
                    setSolForm((prev) => ({ ...prev, tipo_ausencia: value }))
                  }}
                  className={inputClassName}
                >
                  <option value="Vacacion">Vacación</option>
                  <option value="Baja Medica">Baja Médica</option>
                  <option value="Licencia con Goce">Licencia con Goce</option>
                  <option value="Licencia sin Goce">Licencia sin Goce</option>
                </select>
              </FormField>

              <FormField id="sol-dias" label="Días Totales">
                <input
                  id="sol-dias"
                  type="number"
                  min={0.5}
                  step="0.5"
                  value={solForm.dias_totales}
                  onChange={(e) => {
                    const value = e.target.value
                    setSolForm((prev) => ({ ...prev, dias_totales: value }))
                  }}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="sol-inicio" label="Fecha Inicio" required error={solErrors.fecha_inicio}>
                <input
                  id="sol-inicio"
                  type="date"
                  value={solForm.fecha_inicio}
                  onChange={(e) => updateSolDates('fecha_inicio', e.target.value)}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="sol-fin" label="Fecha Fin" required error={solErrors.fecha_fin}>
                <input
                  id="sol-fin"
                  type="date"
                  value={solForm.fecha_fin}
                  onChange={(e) => updateSolDates('fecha_fin', e.target.value)}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="sol-estado" label="Estado">
                <select
                  id="sol-estado"
                  value={solForm.estado}
                  onChange={(e) => {
                    const value = e.target.value
                    setSolForm((prev) => ({ ...prev, estado: value }))
                  }}
                  className={inputClassName}
                >
                  <option value="Pendiente">Pendiente</option>
                  <option value="Aprobado">Aprobado</option>
                  <option value="Rechazado">Rechazado</option>
                </select>
              </FormField>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Solicitar Vacaciones
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            <form
              onSubmit={handleUpdateSolicitud}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="w-28">
                <FormField id="sol-upd-id" label="ID Solicitud">
                  <input
                    id="sol-upd-id"
                    type="number"
                    min={1}
                    value={solUpdate.id}
                    onChange={(e) => setSolUpdate({ ...solUpdate, id: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <div className="flex-1">
                <FormField id="sol-upd-estado" label="Nuevo Estado">
                  <select
                    id="sol-upd-estado"
                    value={solUpdate.estado}
                    onChange={(e) => setSolUpdate({ ...solUpdate, estado: e.target.value })}
                    className={inputClassName}
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="Aprobado">Aprobado</option>
                    <option value="Rechazado">Rechazado</option>
                  </select>
                </FormField>
              </div>
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Actualizar Estado
              </button>
            </form>

            <form
              onSubmit={handleDeleteSolicitud}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="flex-1">
                <FormField id="sol-del-id" label="Eliminar Solicitud (ID)">
                  <input
                    id="sol-del-id"
                    type="number"
                    min={1}
                    placeholder="ID"
                    value={solDeleteId}
                    onChange={(e) => setSolDeleteId(e.target.value)}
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
              <h2 className="text-sm font-semibold text-blue-950">Solicitudes de Ausencias</h2>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                {solicitudes.length}
              </span>
            </div>
            {loading ? (
              <p className="p-6 text-center text-sm text-slate-500">Cargando solicitudes...</p>
            ) : (
              <HrDataTable
                data={solicitudesData}
                columns={solicitudesColumns}
                emptyMessage="No hay solicitudes registradas."
                itemLabel="solicitudes"
              />
            )}
          </div>
        </section>

        {/* Section 2: Saldos de Vacaciones */}
        <section className="space-y-4">
          <form
            onSubmit={handleCreateSaldo}
            className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
          >
            <h2 className="mb-4 text-base font-semibold text-blue-950">
              Nuevo Saldo de Vacaciones
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField id="saldo-emp" label="Empleado" required>
                <select
                  id="saldo-emp"
                  value={saldoForm.empleado_id}
                  onChange={(e) => setSaldoForm({ ...saldoForm, empleado_id: e.target.value })}
                  className={inputClassName}
                >
                  <option value="">Seleccione un empleado</option>
                  {empleados.map((emp, index) => {
                    const empId = getEntityId(emp, 'empleado_id')
                    return (
                      <option key={empId || `saldo-emp-${index}`} value={empId}>
                        {getEmpleadoNombre(emp)}
                      </option>
                    )
                  })}
                </select>
              </FormField>

              <FormField id="saldo-anio" label="Año Periodo">
                <input
                  id="saldo-anio"
                  type="number"
                  value={saldoForm.anio_periodo}
                  onChange={(e) => setSaldoForm({ ...saldoForm, anio_periodo: e.target.value })}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="saldo-ganados" label="Días Ganados">
                <input
                  id="saldo-ganados"
                  type="number"
                  step="0.5"
                  value={saldoForm.dias_ganados}
                  onChange={(e) => setSaldoForm({ ...saldoForm, dias_ganados: e.target.value })}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="saldo-tomados" label="Días Tomados">
                <input
                  id="saldo-tomados"
                  type="number"
                  step="0.5"
                  value={saldoForm.dias_tomados}
                  onChange={(e) => setSaldoForm({ ...saldoForm, dias_tomados: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Guardar Saldo
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            <form
              onSubmit={handleUpdateSaldo}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="w-28">
                <FormField id="saldo-upd-id" label="ID Saldo">
                  <input
                    id="saldo-upd-id"
                    type="number"
                    min={1}
                    value={saldoUpdate.id}
                    onChange={(e) => setSaldoUpdate({ ...saldoUpdate, id: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <div className="flex-1">
                <FormField id="saldo-upd-dias" label="Nuevos Días Tomados">
                  <input
                    id="saldo-upd-dias"
                    type="number"
                    step="0.5"
                    value={saldoUpdate.dias_tomados}
                    onChange={(e) =>
                      setSaldoUpdate({ ...saldoUpdate, dias_tomados: e.target.value })
                    }
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Actualizar Días
              </button>
            </form>

            <form
              onSubmit={handleDeleteSaldo}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="flex-1">
                <FormField id="saldo-del-id" label="Eliminar Saldo (ID)">
                  <input
                    id="saldo-del-id"
                    type="number"
                    min={1}
                    placeholder="ID"
                    value={saldoDeleteId}
                    onChange={(e) => setSaldoDeleteId(e.target.value)}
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
              <h2 className="text-sm font-semibold text-blue-950">Saldos de Vacaciones</h2>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                {saldos.length}
              </span>
            </div>
            {loading ? (
              <p className="p-6 text-center text-sm text-slate-500">Cargando saldos...</p>
            ) : (
              <HrDataTable
                data={saldosData}
                columns={saldosColumns}
                emptyMessage="No hay saldos de vacaciones registrados."
                itemLabel="saldos"
              />
            )}
          </div>
        </section>
      </div>
    </PageShell>
  )
}
