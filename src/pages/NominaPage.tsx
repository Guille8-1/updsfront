import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Empleado, ReciboDetalle, ReciboNomina } from '../types/hr'

const DEFAULT_USER = 'admin'

export function NominaPage() {
  const [recibos, setRecibos] = useState<ReciboNomina[]>([])
  const [detalles, setDetalles] = useState<ReciboDetalle[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const [recForm, setRecForm] = useState({
    empleado_id: '',
    total_ingresos: '',
    total_deducciones: '0',
    neto_pagar: '',
    fecha_pago: '',
  })
  const [recUpdate, setRecUpdate] = useState({ id: '', neto_pagar: '', fecha_pago: '' })
  const [recDeleteId, setRecDeleteId] = useState('')

  const [detForm, setDetForm] = useState({ recibo_id: '', cantidad: '1', monto_calculado: '' })
  const [detUpdate, setDetUpdate] = useState({ id: '', cantidad: '1', monto_calculado: '' })
  const [detDeleteId, setDetDeleteId] = useState('')

  async function refreshAll() {
    const [rRes, dRes] = await Promise.allSettled([
      hrApi.getRecibosNomina(),
      hrApi.getRecibosDetalle(),
    ])
    if (rRes.status === 'fulfilled') setRecibos(rRes.value)
    if (dRes.status === 'fulfilled') setDetalles(dRes.value)
  }

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([
      hrApi.getRecibosNomina(),
      hrApi.getRecibosDetalle(),
      hrApi.getEmpleados(),
    ])
      .then(([rRes, dRes, empRes]) => {
        if (cancelled) return
        if (rRes.status === 'fulfilled') setRecibos(rRes.value)
        if (dRes.status === 'fulfilled') setDetalles(dRes.value)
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
    () => new Map(empleados.map((e) => [getEntityId(e, 'empleado_id'), getEmpleadoNombre(e)])),
    [empleados],
  )

  async function handleCreateRecibo(e: FormEvent) {
    e.preventDefault()
    if (!recForm.empleado_id || !recForm.total_ingresos || !recForm.neto_pagar || !recForm.fecha_pago) {
      setApiError('Complete empleado, ingresos, neto a pagar y fecha de pago.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createReciboNomina({
        empleado_id: Number(recForm.empleado_id),
        total_ingresos: Number(recForm.total_ingresos),
        total_deducciones: Number(recForm.total_deducciones),
        neto_pagar: Number(recForm.neto_pagar),
        fecha_pago: recForm.fecha_pago,
        usuario: DEFAULT_USER,
      })
      setRecForm({
        empleado_id: '',
        total_ingresos: '',
        total_deducciones: '0',
        neto_pagar: '',
        fecha_pago: '',
      })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al registrar recibo.')
    }
  }

  async function handleUpdateRecibo(e: FormEvent) {
    e.preventDefault()
    if (!recUpdate.id || !recUpdate.neto_pagar || !recUpdate.fecha_pago) return
    try {
      setApiError(null)
      await hrApi.updateReciboNominaPago(Number(recUpdate.id), {
        neto_pagar: Number(recUpdate.neto_pagar),
        fecha_pago: recUpdate.fecha_pago,
        usuario: DEFAULT_USER,
      })
      setRecUpdate({ id: '', neto_pagar: '', fecha_pago: '' })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar pago.')
    }
  }

  async function handleDeleteRecibo(e: FormEvent) {
    e.preventDefault()
    if (!recDeleteId) return
    try {
      setApiError(null)
      await hrApi.deleteReciboNomina(Number(recDeleteId))
      setRecDeleteId('')
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar recibo.')
    }
  }

  async function handleCreateDetalle(e: FormEvent) {
    e.preventDefault()
    if (!detForm.recibo_id || !detForm.monto_calculado) {
      setApiError('Seleccione un recibo e ingrese el monto calculado.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createReciboDetalle({
        recibo_id: Number(detForm.recibo_id),
        cantidad: Number(detForm.cantidad),
        monto_calculado: Number(detForm.monto_calculado),
        usuario: DEFAULT_USER,
      })
      setDetForm({ recibo_id: '', cantidad: '1', monto_calculado: '' })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al registrar detalle.')
    }
  }

  async function handleUpdateDetalle(e: FormEvent) {
    e.preventDefault()
    if (!detUpdate.id || !detUpdate.monto_calculado) return
    try {
      setApiError(null)
      await hrApi.updateReciboDetalleMonto(Number(detUpdate.id), {
        cantidad: Number(detUpdate.cantidad),
        monto_calculado: Number(detUpdate.monto_calculado),
        usuario: DEFAULT_USER,
      })
      setDetUpdate({ id: '', cantidad: '1', monto_calculado: '' })
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar detalle.')
    }
  }

  async function handleDeleteDetalle(e: FormEvent) {
    e.preventDefault()
    if (!detDeleteId) return
    try {
      setApiError(null)
      await hrApi.deleteReciboDetalle(Number(detDeleteId))
      setDetDeleteId('')
      await refreshAll()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar detalle.')
    }
  }

  const recibosData = useMemo(
    () =>
      recibos.map((r) => ({
        id: r.id,
        empleado: empleadoMap.get(String(r.empleado_id)) ?? `#${r.empleado_id}`,
        ingresos: r.total_ingresos,
        deducciones: r.total_deducciones,
        neto: r.neto_pagar,
        fecha_pago: String(r.fecha_pago).slice(0, 10),
      })),
    [recibos, empleadoMap],
  )

  const recibosCols = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Empleado', data: 'empleado' },
      { title: 'Ingresos', data: 'ingresos' },
      { title: 'Deducciones', data: 'deducciones' },
      { title: 'Neto Pagar', data: 'neto' },
      { title: 'Fecha Pago', data: 'fecha_pago' },
    ],
    [],
  )

  const detallesData = useMemo(
    () =>
      detalles.map((d) => ({
        id: d.id,
        recibo_id: d.recibo_id,
        cantidad: d.cantidad,
        monto_calculado: d.monto_calculado,
      })),
    [detalles],
  )

  const detallesCols = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Recibo ID', data: 'recibo_id' },
      { title: 'Cantidad', data: 'cantidad' },
      { title: 'Monto Calculado', data: 'monto_calculado' },
    ],
    [],
  )

  return (
    <PageShell title="Nómina y Recibos" subtitle="Manage payroll receipts (RecibosNomina) and line details (RecibosDetalle).">
      <div className="space-y-8">
        {apiError && (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {apiError}
          </p>
        )}

        {/* Recibos Nomina */}
        <section className="space-y-4">
          <form
            onSubmit={handleCreateRecibo}
            className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
          >
            <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Recibo de Nómina</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <FormField id="rec-emp" label="Empleado" required>
                <select
                  id="rec-emp"
                  value={recForm.empleado_id}
                  onChange={(e) => setRecForm({ ...recForm, empleado_id: e.target.value })}
                  className={inputClassName}
                >
                  <option value="">Seleccione</option>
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

              <FormField id="rec-ing" label="Total Ingresos" required>
                <input
                  id="rec-ing"
                  type="number"
                  step="0.01"
                  value={recForm.total_ingresos}
                  onChange={(e) => setRecForm({ ...recForm, total_ingresos: e.target.value })}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="rec-ded" label="Total Deducciones">
                <input
                  id="rec-ded"
                  type="number"
                  step="0.01"
                  value={recForm.total_deducciones}
                  onChange={(e) => setRecForm({ ...recForm, total_deducciones: e.target.value })}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="rec-neto" label="Neto a Pagar" required>
                <input
                  id="rec-neto"
                  type="number"
                  step="0.01"
                  value={recForm.neto_pagar}
                  onChange={(e) => setRecForm({ ...recForm, neto_pagar: e.target.value })}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="rec-fecha" label="Fecha Pago" required>
                <input
                  id="rec-fecha"
                  type="date"
                  value={recForm.fecha_pago}
                  onChange={(e) => setRecForm({ ...recForm, fecha_pago: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Guardar Recibo
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            <form
              onSubmit={handleUpdateRecibo}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="w-20">
                <FormField id="rec-upd-id" label="ID">
                  <input
                    id="rec-upd-id"
                    type="number"
                    min={1}
                    value={recUpdate.id}
                    onChange={(e) => setRecUpdate({ ...recUpdate, id: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <div className="w-28">
                <FormField id="rec-upd-neto" label="Neto Pagar">
                  <input
                    id="rec-upd-neto"
                    type="number"
                    step="0.01"
                    value={recUpdate.neto_pagar}
                    onChange={(e) => setRecUpdate({ ...recUpdate, neto_pagar: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <div className="flex-1">
                <FormField id="rec-upd-fecha" label="Fecha Pago">
                  <input
                    id="rec-upd-fecha"
                    type="date"
                    value={recUpdate.fecha_pago}
                    onChange={(e) => setRecUpdate({ ...recUpdate, fecha_pago: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Actualizar Pago
              </button>
            </form>

            <form
              onSubmit={handleDeleteRecibo}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="flex-1">
                <FormField id="rec-del-id" label="Eliminar Recibo (ID)">
                  <input
                    id="rec-del-id"
                    type="number"
                    min={1}
                    placeholder="ID"
                    value={recDeleteId}
                    onChange={(e) => setRecDeleteId(e.target.value)}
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
              <h2 className="text-sm font-semibold text-blue-950">Recibos de Nómina</h2>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                {recibos.length}
              </span>
            </div>
            {loading ? (
              <p className="p-6 text-center text-sm text-slate-500">Cargando recibos...</p>
            ) : (
              <HrDataTable
                data={recibosData}
                columns={recibosCols}
                emptyMessage="No hay recibos registrados."
                itemLabel="recibos"
              />
            )}
          </div>
        </section>

        {/* Recibos Detalle */}
        <section className="space-y-4">
          <form
            onSubmit={handleCreateDetalle}
            className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
          >
            <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Detalle de Recibo</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="det-rec" label="Recibo" required>
                <select
                  id="det-rec"
                  value={detForm.recibo_id}
                  onChange={(e) => setDetForm({ ...detForm, recibo_id: e.target.value })}
                  className={inputClassName}
                >
                  <option value="">Seleccione un recibo</option>
                  {recibos.map((r) => {
                    const reciboId = getEntityId(r, 'recibo_id')
                    return (
                      <option key={reciboId} value={reciboId}>
                        Recibo #{reciboId} (
                        {empleadoMap.get(String(r.empleado_id)) ?? `Emp #${r.empleado_id}`})
                      </option>
                    )
                  })}
                </select>
              </FormField>

              <FormField id="det-cant" label="Cantidad">
                <input
                  id="det-cant"
                  type="number"
                  step="0.01"
                  value={detForm.cantidad}
                  onChange={(e) => setDetForm({ ...detForm, cantidad: e.target.value })}
                  className={inputClassName}
                />
              </FormField>

              <FormField id="det-monto" label="Monto Calculado" required>
                <input
                  id="det-monto"
                  type="number"
                  step="0.01"
                  value={detForm.monto_calculado}
                  onChange={(e) => setDetForm({ ...detForm, monto_calculado: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Guardar Detalle
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            <form
              onSubmit={handleUpdateDetalle}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="w-20">
                <FormField id="det-upd-id" label="ID">
                  <input
                    id="det-upd-id"
                    type="number"
                    min={1}
                    value={detUpdate.id}
                    onChange={(e) => setDetUpdate({ ...detUpdate, id: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <div className="w-24">
                <FormField id="det-upd-cant" label="Cantidad">
                  <input
                    id="det-upd-cant"
                    type="number"
                    step="0.01"
                    value={detUpdate.cantidad}
                    onChange={(e) => setDetUpdate({ ...detUpdate, cantidad: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <div className="flex-1">
                <FormField id="det-upd-monto" label="Monto Calculado">
                  <input
                    id="det-upd-monto"
                    type="number"
                    step="0.01"
                    value={detUpdate.monto_calculado}
                    onChange={(e) => setDetUpdate({ ...detUpdate, monto_calculado: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Actualizar Monto
              </button>
            </form>

            <form
              onSubmit={handleDeleteDetalle}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
            >
              <div className="flex-1">
                <FormField id="det-del-id" label="Eliminar Detalle (ID)">
                  <input
                    id="det-del-id"
                    type="number"
                    min={1}
                    placeholder="ID"
                    value={detDeleteId}
                    onChange={(e) => setDetDeleteId(e.target.value)}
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
              <h2 className="text-sm font-semibold text-blue-950">Detalles de Recibo</h2>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                {detalles.length}
              </span>
            </div>
            {loading ? (
              <p className="p-6 text-center text-sm text-slate-500">Cargando detalles...</p>
            ) : (
              <HrDataTable
                data={detallesData}
                columns={detallesCols}
                emptyMessage="No hay detalles registrados."
                itemLabel="detalles"
              />
            )}
          </div>
        </section>
      </div>
    </PageShell>
  )
}
