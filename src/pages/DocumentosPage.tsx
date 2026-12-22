import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { DocumentoEmpleado, Empleado } from '../types/hr'

const DEFAULT_USER = 'admin'

export function DocumentosPage() {
  const [documentos, setDocumentos] = useState<DocumentoEmpleado[]>([])
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const [form, setForm] = useState({
    empleado_id: '',
    tipo_documento: 'CI',
    nombre_archivo: '',
    url_almacenamiento: '',
    fecha_subida: new Date().toISOString().slice(0, 10),
    fecha_vencimiento: '',
  })

  const [updateForm, setUpdateForm] = useState({ id: '', fecha_vencimiento: '' })
  const [deleteId, setDeleteId] = useState('')

  async function refresh() {
    setDocumentos(await hrApi.getDocumentos())
  }

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([hrApi.getDocumentos(), hrApi.getEmpleados()])
      .then(([docRes, empRes]) => {
        if (cancelled) return
        if (docRes.status === 'fulfilled') setDocumentos(docRes.value)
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!form.empleado_id || !form.nombre_archivo.trim() || !form.url_almacenamiento.trim()) {
      setApiError('Complete empleado, nombre de archivo y URL.')
      return
    }
    try {
      setApiError(null)
      await hrApi.createDocumento({
        empleado_id: Number(form.empleado_id),
        tipo_documento: form.tipo_documento,
        nombre_archivo: form.nombre_archivo.trim(),
        url_almacenamiento: form.url_almacenamiento.trim(),
        fecha_subida: form.fecha_subida,
        fecha_vencimiento: form.fecha_vencimiento || null,
        usuario: DEFAULT_USER,
      })
      setForm({
        empleado_id: '',
        tipo_documento: 'CI',
        nombre_archivo: '',
        url_almacenamiento: '',
        fecha_subida: new Date().toISOString().slice(0, 10),
        fecha_vencimiento: '',
      })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al registrar documento.')
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault()
    if (!updateForm.id || !updateForm.fecha_vencimiento) return
    try {
      setApiError(null)
      await hrApi.updateDocumentoVencimiento(Number(updateForm.id), {
        fecha_vencimiento: updateForm.fecha_vencimiento,
        usuario: DEFAULT_USER,
      })
      setUpdateForm({ id: '', fecha_vencimiento: '' })
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar vencimiento.')
    }
  }

  async function handleDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteDocumento(Number(deleteId))
      setDeleteId('')
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar documento.')
    }
  }

  const tableData = useMemo(
    () =>
      documentos.map((d) => ({
        id: d.id,
        empleado: empleadoMap.get(String(d.empleado_id)) ?? `#${d.empleado_id}`,
        tipo: d.tipo_documento,
        archivo: d.nombre_archivo,
        subida: String(d.fecha_subida).slice(0, 10),
        vencimiento: d.fecha_vencimiento ? String(d.fecha_vencimiento).slice(0, 10) : '-',
      })),
    [documentos, empleadoMap],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Empleado', data: 'empleado' },
      { title: 'Tipo', data: 'tipo' },
      { title: 'Archivo', data: 'archivo' },
      { title: 'Subida', data: 'subida' },
      { title: 'Vencimiento', data: 'vencimiento' },
    ],
    [],
  )

  return (
    <PageShell title="Documentos" subtitle="Manage employee documents and expiration dates.">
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
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Documento</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="doc-emp" label="Empleado" required>
              <select
                id="doc-emp"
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

            <FormField id="doc-tipo" label="Tipo Documento">
              <input
                id="doc-tipo"
                type="text"
                value={form.tipo_documento}
                onChange={(e) => setForm({ ...form, tipo_documento: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="doc-archivo" label="Nombre Archivo" required>
              <input
                id="doc-archivo"
                type="text"
                placeholder="Ej. ci_camila.pdf"
                value={form.nombre_archivo}
                onChange={(e) => setForm({ ...form, nombre_archivo: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="doc-url" label="URL Almacenamiento" required>
              <input
                id="doc-url"
                type="text"
                placeholder="Ej. https://storage.local/docs/ci.pdf"
                value={form.url_almacenamiento}
                onChange={(e) => setForm({ ...form, url_almacenamiento: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="doc-subida" label="Fecha Subida">
              <input
                id="doc-subida"
                type="date"
                value={form.fecha_subida}
                onChange={(e) => setForm({ ...form, fecha_subida: e.target.value })}
                className={inputClassName}
              />
            </FormField>

            <FormField id="doc-venc" label="Fecha Vencimiento">
              <input
                id="doc-venc"
                type="date"
                value={form.fecha_vencimiento}
                onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })}
                className={inputClassName}
              />
            </FormField>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Guardar Documento
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdate}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="doc-upd-id" label="ID">
                <input
                  id="doc-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="flex-1">
              <FormField id="doc-upd-venc" label="Nuevo Vencimiento">
                <input
                  id="doc-upd-venc"
                  type="date"
                  value={updateForm.fecha_vencimiento}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, fecha_vencimiento: e.target.value })
                  }
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Vencimiento
            </button>
          </form>

          <form
            onSubmit={handleDelete}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="doc-del-id" label="Eliminar Documento (ID)">
                <input
                  id="doc-del-id"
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
            <h2 className="text-sm font-semibold text-blue-950">Documentos Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {documentos.length}
            </span>
          </div>
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando documentos...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay documentos registrados."
              itemLabel="documentos"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
