import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Cargo, ContratoHistorial, Departamento, Empleado, Sede } from '../types/hr'

const DEFAULT_USER = 'admin'

export function ContratosPage() {
  const [contratos, setContratos] = useState<ContratoHistorial[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [cargos, setCargos] = useState<Cargo[]>([])
  const [departamentos, setDepartamentos] = useState<Departamento[]>([])
  const [sedes, setSedes] = useState<Sede[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const [form, setForm] = useState({
    empleado_id: '',
    cargo_id: '',
    departamento_id: '',
    sede_id: '',
    tipo_contrato: 'Indefinido',
    modalidad: 'Presencial',
    fecha_inicio: '',
    fecha_fin: '',
    es_actual: true,
  })

  const [updateForm, setUpdateForm] = useState({
    id: '',
    modalidad: 'Hibrido',
    es_actual: true,
  })
  const [deleteId, setDeleteId] = useState('')

  async function refresh() {
    setContratos(await hrApi.getContratos())
  }

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([
      hrApi.getContratos(),
      hrApi.getEmpleados(),
      hrApi.getCargos(),
      hrApi.getDepartamentos(),
      hrApi.getSedes(),
    ])
      .then(([conRes, empRes, carRes, depRes, sedRes]) => {
        if (cancelled) return
        if (conRes.status === 'fulfilled') setContratos(conRes.value)
        if (empRes.status === 'fulfilled') setEmpleados(empRes.value)
        if (carRes.status === 'fulfilled') setCargos(carRes.value)
        if (depRes.status === 'fulfilled') setDepartamentos(depRes.value)
        if (sedRes.status === 'fulfilled') setSedes(sedRes.value)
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
  const cargoMap = useMemo(
    () => new Map(cargos.map((c) => [getEntityId(c, 'cargo_id'), c.nombre])),
    [cargos],
  )
  const deptMap = useMemo(
    () => new Map(departamentos.map((d) => [getEntityId(d, 'departamento_id'), d.nombre])),
    [departamentos],
  )
  const sedeMap = useMemo(
    () => new Map(sedes.map((s) => [getEntityId(s, 'sede_id'), s.nombre])),
    [sedes],
  )

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (
      !form.empleado_id ||
      !form.cargo_id ||
      !form.departamento_id ||
      !form.sede_id ||
      !form.fecha_inicio
    ) {
      setApiError('Complete empleado, cargo, departamento, sede y fecha de inicio.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createContrato({
        empleado_id: Number(form.empleado_id),
        cargo_id: Number(form.cargo_id),
        departamento_id: Number(form.departamento_id),
        sede_id: Number(form.sede_id),
        tipo_contrato: form.tipo_contrato,
        modalidad: form.modalidad,
        fecha_inicio: form.fecha_inicio,
        fecha_fin: form.fecha_fin || null,
        es_actual: form.es_actual,
        usuario: DEFAULT_USER,
      })
      setForm({
        empleado_id: '',
        cargo_id: '',
        departamento_id: '',
        sede_id: '',
        tipo_contrato: 'Indefinido',
        modalidad: 'Presencial',
        fecha_inicio: '',
        fecha_fin: '',
        es_actual: true,
      })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al registrar contrato.')
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault()
    if (!updateForm.id) return
    try {
      setApiError(null)
      await hrApi.updateContratoModalidad(Number(updateForm.id), {
        modalidad: updateForm.modalidad,
        es_actual: updateForm.es_actual,
        usuario: DEFAULT_USER,
      })
      setUpdateForm({ id: '', modalidad: 'Hibrido', es_actual: true })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar modalidad.')
    }
  }

  async function handleDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteContrato(Number(deleteId))
      setDeleteId('')
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar contrato.')
    }
  }

  const tableData = useMemo(
    () =>
      contratos.map((c) => ({
        id: c.id,
        empleado: empleadoMap.get(String(c.empleado_id)) ?? `#${c.empleado_id}`,
        cargo: cargoMap.get(String(c.cargo_id)) ?? `#${c.cargo_id}`,
        departamento: deptMap.get(String(c.departamento_id)) ?? `#${c.departamento_id}`,
        sede: sedeMap.get(String(c.sede_id)) ?? `#${c.sede_id}`,
        tipo: c.tipo_contrato,
        modalidad: c.modalidad,
        inicio: String(c.fecha_inicio).slice(0, 10),
        actual: c.es_actual ? 'Sí' : 'No',
      })),
    [contratos, empleadoMap, cargoMap, deptMap, sedeMap],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Empleado', data: 'empleado' },
      { title: 'Cargo', data: 'cargo' },
      { title: 'Departamento', data: 'departamento' },
      { title: 'Sede', data: 'sede' },
      { title: 'Tipo', data: 'tipo' },
      { title: 'Modalidad', data: 'modalidad' },
      { title: 'Inicio', data: 'inicio' },
      { title: 'Actual', data: 'actual' },
    ],
    [],
  )

  return (
    <PageShell title="Contratos" subtitle="Manage employee contract history and assignments.">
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
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Contrato</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="con-emp" label="Empleado" required>
              <select
                id="con-emp"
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

            <FormField id="con-cargo" label="Cargo" required>
              <select
                id="con-cargo"
                value={form.cargo_id}
                onChange={(e) => setForm({ ...form, cargo_id: e.target.value })}
                className={inputClassName}
              >
                <option value="">Seleccione un cargo</option>
                {cargos.map((c) => {
                  const cargoId = getEntityId(c, 'cargo_id')
                  return (
                    <option key={cargoId} value={cargoId}>
                      {c.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="con-dept" label="Departamento" required>
              <select
                id="con-dept"
                value={form.departamento_id}
                onChange={(e) => setForm({ ...form, departamento_id: e.target.value })}
                className={inputClassName}
              >
                <option value="">Seleccione un departamento</option>
                {departamentos.map((d) => {
                  const deptId = getEntityId(d, 'departamento_id')
                  return (
                    <option key={deptId} value={deptId}>
                      {d.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="con-sede" label="Sede" required>
              <select
                id="con-sede"
                value={form.sede_id}
                onChange={(e) => setForm({ ...form, sede_id: e.target.value })}
                className={inputClassName}
              >
                <option value="">Seleccione una sede</option>
                {sedes.map((s) => {
                  const sedeId = getEntityId(s, 'sede_id')
                  return (
                    <option key={sedeId} value={sedeId}>
                      {s.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="con-tipo" label="Tipo de Contrato">
              <select
                id="con-tipo"
                value={form.tipo_contrato}
                onChange={(e) => setForm({ ...form, tipo_contrato: e.target.value })}
                className={inputClassName}
              >
                <option value="Indefinido">Indefinido</option>
                <option value="Plazo Fijo">Plazo Fijo</option>
                <option value="Pasantia">Pasantía</option>
                <option value="Consultoria">Consultoría</option>
              </select>
            </FormField>

            <FormField id="con-mod" label="Modalidad">
              <select
                id="con-mod"
                value={form.modalidad}
                onChange={(e) => setForm({ ...form, modalidad: e.target.value })}
                className={inputClassName}
              >
                <option value="Presencial">Presencial</option>
                <option value="Hibrido">Híbrido</option>
                <option value="Remoto">Remoto</option>
              </select>
            </FormField>

            <FormField id="con-inicio" label="Fecha Inicio" required>
              <input
                id="con-inicio"
                type="date"
                value={form.fecha_inicio}
                onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="con-fin" label="Fecha Fin">
              <input
                id="con-fin"
                type="date"
                value={form.fecha_fin}
                onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="con-actual" label="Contrato Actual">
              <select
                id="con-actual"
                value={form.es_actual ? '1' : '0'}
                onChange={(e) => setForm({ ...form, es_actual: e.target.value === '1' })}
                className={inputClassName}
              >
                <option value="1">Sí</option>
                <option value="0">No</option>
              </select>
            </FormField>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Guardar Contrato
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdate}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="con-upd-id" label="ID">
                <input
                  id="con-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="flex-1">
              <FormField id="con-upd-mod" label="Nueva Modalidad">
                <select
                  id="con-upd-mod"
                  value={updateForm.modalidad}
                  onChange={(e) => setUpdateForm({ ...updateForm, modalidad: e.target.value })}
                  className={inputClassName}
                >
                  <option value="Presencial">Presencial</option>
                  <option value="Hibrido">Híbrido</option>
                  <option value="Remoto">Remoto</option>
                </select>
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Modalidad
            </button>
          </form>

          <form
            onSubmit={handleDelete}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="con-del-id" label="Eliminar Contrato (ID)">
                <input
                  id="con-del-id"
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
            <h2 className="text-sm font-semibold text-blue-950">Contratos Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {contratos.length}
            </span>
          </div>
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando contratos...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay contratos registrados."
              itemLabel="contratos"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
