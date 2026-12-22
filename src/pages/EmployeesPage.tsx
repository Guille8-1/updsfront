import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getEmpleadoNombre, getEntityId, hrApi } from '../api/hrApi'
import { FormField, inputClassName } from '../components/FormField'
import { HrDataTable } from '../components/HrDataTable'
import { PageShell } from '../components/PageShell'
import type { Cargo, Departamento, Empleado, Sede } from '../types/hr'

type EmpleadoForm = Omit<Empleado, 'id' | 'usuario'>

const DEFAULT_USER = 'admin'

const initialForm: EmpleadoForm = {
  tipo_documento: 'CI',
  numero_documento: '',
  nombres: '',
  primer_apellido: '',
  segundo_apellido: '',
  fecha_nacimiento: '',
  correo_corporativo: '',
  telefono_movil: '',
  contacto_emergencia_nombre: '',
  contacto_emergencia_telefono: '',
  estado_laboral: 'Activo',
  banco_nombre: '',
  numero_cuenta_bancaria: '',
  sede_id: '',
  departamento_id: '',
  cargo_id: '',
  rol_id: '',
  rol_nombre:''
}

export function EmployeesPage() {
  const [empleados, setEmpleados] = useState<Empleado[]>([])
  const [sedesOptions, setSedesOptions] = useState<Sede[]>([])
  const [departamentosOptions, setDepartamentosOptions] = useState<Departamento[]>([])
  const [cargosOptions, setCargosOptions] = useState<Cargo[]>([])
  const [form, setForm] = useState<EmpleadoForm>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof EmpleadoForm, string>>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [updateForm, setUpdateForm] = useState({
    id: '',
    banco_nombre: '',
    numero_cuenta_bancaria: '',
  })
  const [editId, setEditId] = useState('')
  const [editForm, setEditForm] = useState<EmpleadoForm>(initialForm)
  const [deleteId, setDeleteId] = useState('')

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([
      hrApi.getEmpleados(),
      hrApi.getSedes(),
      hrApi.getDepartamentos(),
      hrApi.getCargos(),
    ])
      .then(([empsRes, sedesRes, deptsRes, cargosRes]) => {
        if (cancelled) return

        if (empsRes.status === 'fulfilled') {
          setEmpleados(empsRes.value)
        } else {
          setApiError(
            empsRes.reason instanceof Error
              ? empsRes.reason.message
              : 'Error al cargar empleados.',
          )
        }

        if (sedesRes.status === 'fulfilled') setSedesOptions(sedesRes.value)
        if (deptsRes.status === 'fulfilled') setDepartamentosOptions(deptsRes.value)
        if (cargosRes.status === 'fulfilled') setCargosOptions(cargosRes.value)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  function updateField(field: keyof EmpleadoForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function validate(): boolean {
    const nextErrors: Partial<Record<keyof EmpleadoForm, string>> = {}

    if (!form.numero_documento.trim()) {
      nextErrors.numero_documento = 'El número de documento es requerido.'
    }
    if (!form.nombres.trim()) {
      nextErrors.nombres = 'Los nombres son requeridos.'
    }
    if (!form.primer_apellido.trim()) {
      nextErrors.primer_apellido = 'El primer apellido es requerido.'
    }
    if (!form.fecha_nacimiento) {
      nextErrors.fecha_nacimiento = 'La fecha de nacimiento es requerida.'
    }
    if (!form.correo_corporativo.trim()) {
      nextErrors.correo_corporativo = 'El correo corporativo es requerido.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo_corporativo.trim())) {
      nextErrors.correo_corporativo = 'Ingrese un correo electrónico válido.'
    }
    if (!form.telefono_movil.trim()) {
      nextErrors.telefono_movil = 'El teléfono móvil es requerido.'
    }
    if (!form.contacto_emergencia_nombre.trim()) {
      nextErrors.contacto_emergencia_nombre = 'El nombre de contacto de emergencia es requerido.'
    }
    if (!form.contacto_emergencia_telefono.trim()) {
      nextErrors.contacto_emergencia_telefono =
        'El teléfono de contacto de emergencia es requerido.'
    }
    if (!form.banco_nombre.trim()) {
      nextErrors.banco_nombre = 'El nombre del banco es requerido.'
    }
    if (!form.numero_cuenta_bancaria.trim()) {
      nextErrors.numero_cuenta_bancaria = 'El número de cuenta bancaria es requerido.'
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
      await hrApi.createEmpleado({
        tipo_documento: form.tipo_documento,
        numero_documento: form.numero_documento.trim(),
        nombres: form.nombres.trim(),
        primer_apellido: form.primer_apellido.trim(),
        segundo_apellido: form.segundo_apellido.trim(),
        fecha_nacimiento: form.fecha_nacimiento,
        correo_corporativo: form.correo_corporativo.trim(),
        telefono_movil: form.telefono_movil.trim(),
        contacto_emergencia_nombre: form.contacto_emergencia_nombre.trim(),
        contacto_emergencia_telefono: form.contacto_emergencia_telefono.trim(),
        estado_laboral: form.estado_laboral,
        banco_nombre: form.banco_nombre.trim(),
        numero_cuenta_bancaria: form.numero_cuenta_bancaria.trim(),
        usuario: DEFAULT_USER,
        sede_id: form.sede_id,
        departamento_id: form.departamento_id,
        cargo_id: form.cargo_id,
        rol_id: form.rol_id,
        rol_nombre: ''
      })
      setForm(initialForm)
      setErrors({})
      const updated = await hrApi.getEmpleados()
      setEmpleados(updated)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al guardar el empleado.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleSelectEditEmpleado(selectedId: string) {
    setEditId(selectedId)
    if (!selectedId) {
      setEditForm(initialForm)
      return
    }
    const emp = empleados.find((item) => getEntityId(item, 'empleado_id') === selectedId)
    if (!emp) return

    const raw = emp as unknown as Record<string, unknown>

    setEditForm({
      tipo_documento: emp.tipo_documento || 'CI',
      numero_documento: emp.numero_documento || '',
      nombres: String(raw.nombres ?? raw.nombre ?? ''),
      primer_apellido: emp.primer_apellido || '',
      segundo_apellido: emp.segundo_apellido || '',
      fecha_nacimiento: emp.fecha_nacimiento ? String(emp.fecha_nacimiento).slice(0, 10) : '',
      correo_corporativo: emp.correo_corporativo || '',
      telefono_movil: emp.telefono_movil || '',
      contacto_emergencia_nombre: emp.contacto_emergencia_nombre || '',
      contacto_emergencia_telefono: emp.contacto_emergencia_telefono || '',
      estado_laboral: emp.estado_laboral || 'Activo',
      banco_nombre: emp.banco_nombre || '',
      numero_cuenta_bancaria: emp.numero_cuenta_bancaria || '',
      sede_id: emp.sede_id ? String(emp.sede_id) : '',
      departamento_id: emp.departamento_id ? String(emp.departamento_id) : '',
      cargo_id: emp.cargo_id ? String(emp.cargo_id) : '',
      rol_id: emp.rol_id ? String(emp.rol_id) : '',
      rol_nombre: emp.rol_nombre || '',
    })
  }

  async function handleUpdateEmpleado(e: FormEvent) {
    e.preventDefault()
    if (!editId) {
      setApiError('Seleccione un empleado para editar.')
      return
    }
    if (!editForm.nombres.trim() || !editForm.primer_apellido.trim() || !editForm.fecha_nacimiento) {
      setApiError('Complete nombres, primer apellido y fecha de nacimiento para actualizar.')
      return
    }
    try {
      setApiError(null)
      await hrApi.updateEmpleado(Number(editId), {
        tipo_documento: editForm.tipo_documento,
        numero_documento: editForm.numero_documento.trim(),
        nombres: editForm.nombres.trim(),
        primer_apellido: editForm.primer_apellido.trim(),
        segundo_apellido: editForm.segundo_apellido.trim(),
        fecha_nacimiento: editForm.fecha_nacimiento,
        correo_corporativo: editForm.correo_corporativo.trim(),
        telefono_movil: editForm.telefono_movil.trim(),
        contacto_emergencia_nombre: editForm.contacto_emergencia_nombre.trim(),
        contacto_emergencia_telefono: editForm.contacto_emergencia_telefono.trim(),
        estado_laboral: editForm.estado_laboral,
        banco_nombre: editForm.banco_nombre.trim(),
        numero_cuenta_bancaria: editForm.numero_cuenta_bancaria.trim(),
        usuario: DEFAULT_USER,
        sede_id: editForm.sede_id,
        departamento_id: editForm.departamento_id,
        cargo_id: editForm.cargo_id,
        rol_id: editForm.rol_id,
      })
      setEditId('')
      setEditForm(initialForm)
      setEmpleados(await hrApi.getEmpleados())
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar empleado.')
    }
  }

  async function handleUpdateBanco(e: FormEvent) {
    e.preventDefault()
    if (
      !updateForm.id ||
      !updateForm.banco_nombre.trim() ||
      !updateForm.numero_cuenta_bancaria.trim()
    ) {
      setApiError('Complete ID, banco y número de cuenta para actualizar.')
      return
    }
    try {
      setApiError(null)
      await hrApi.updateEmpleadoBanco(Number(updateForm.id), {
        banco_nombre: updateForm.banco_nombre.trim(),
        numero_cuenta_bancaria: updateForm.numero_cuenta_bancaria.trim(),
      })
      setUpdateForm({ id: '', banco_nombre: '', numero_cuenta_bancaria: '' })
      setEmpleados(await hrApi.getEmpleados())
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al actualizar banco.')
    }
  }

  async function handleDeleteEmpleado(e: FormEvent) {
    e.preventDefault()
    if (!deleteId) return
    try {
      setApiError(null)
      await hrApi.deleteEmpleado(Number(deleteId))
      setDeleteId('')
      setEmpleados(await hrApi.getEmpleados())
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error al eliminar empleado.')
    }
  }

  const tableData = useMemo(
    () =>
      empleados.map((emp) => {
        const raw = emp as unknown as Record<string, unknown>
        const nombres = String(raw.nombres ?? raw.nombre ?? '')
        const primerApellido = String(raw.primer_apellido ?? '')
        const segundoApellido = String(raw.segundo_apellido ?? '')
        const nombreCompleto = [nombres, primerApellido, segundoApellido]
          .filter(Boolean)
          .join(' ')

        return {
          id: getEntityId(emp, 'empleado_id'),
          documento: `${emp.tipo_documento ?? ''} ${emp.numero_documento ?? ''}`.trim(),
          nombreCompleto,
          correo: emp.correo_corporativo ?? '',
          telefono: emp.telefono_movil ?? '',
          banco: emp.banco_nombre
            ? `${emp.banco_nombre} (${emp.numero_cuenta_bancaria ?? ''})`
            : emp.numero_cuenta_bancaria ?? '',
          estado: emp.estado_laboral ?? '',
          rol: emp.rol_nombre,
        }
      }),
    [empleados],
  )

  const columns = useMemo(
    () => [
      { title: 'ID', data: 'id' },
      { title: 'Documento', data: 'documento' },
      { title: 'Nombre Completo', data: 'nombreCompleto' },
      { title: 'Correo', data: 'correo' },
      { title: 'Teléfono', data: 'telefono' },
      { title: 'Banco / Cuenta', data: 'banco' },
      { title: 'Estado', data: 'estado' },
      { title: 'Rol', data: 'rol' },
    ],
    [],
  )
  console.log(empleados);
  return (
    <PageShell title="Empleados" subtitle="Create and manage employee records.">
      <div className="space-y-6">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Nuevo Empleado</h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="emp-tipo-doc" label="Tipo de Documento">
              <select
                id="emp-tipo-doc"
                value={form.tipo_documento}
                onChange={(e) => updateField('tipo_documento', e.target.value)}
                className={inputClassName}
              >
                <option value="CI">CI</option>
                <option value="Pasaporte">Pasaporte</option>
                <option value="CE">Carnet de Extranjería</option>
              </select>
            </FormField>

            <FormField
              id="emp-num-doc"
              label="Número de Documento"
              required
              error={errors.numero_documento}
            >
              <input
                id="emp-num-doc"
                type="text"
                placeholder="Ej. 4829103 LP"
                value={form.numero_documento}
                onChange={(e) => updateField('numero_documento', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField id="emp-nombres" label="Nombres" required error={errors.nombres}>
              <input
                id="emp-nombres"
                type="text"
                placeholder="Ej. Camila Andrea"
                value={form.nombres}
                onChange={(e) => updateField('nombres', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="emp-primer-apellido"
              label="Primer Apellido"
              required
              error={errors.primer_apellido}
            >
              <input
                id="emp-primer-apellido"
                type="text"
                placeholder="Ej. Mamani"
                value={form.primer_apellido}
                onChange={(e) => updateField('primer_apellido', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField id="emp-segundo-apellido" label="Segundo Apellido">
              <input
                id="emp-segundo-apellido"
                type="text"
                placeholder="Ej. Quispe"
                value={form.segundo_apellido}
                onChange={(e) => updateField('segundo_apellido', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="emp-fecha-nac"
              label="Fecha de Nacimiento"
              required
              error={errors.fecha_nacimiento}
            >
              <input
                id="emp-fecha-nac"
                type="date"
                value={form.fecha_nacimiento}
                onChange={(e) => updateField('fecha_nacimiento', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="emp-correo"
              label="Correo Corporativo"
              required
              error={errors.correo_corporativo}
            >
              <input
                id="emp-correo"
                type="email"
                placeholder="Ej. c.mamani@empresa.bo"
                value={form.correo_corporativo}
                onChange={(e) => updateField('correo_corporativo', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="emp-telefono"
              label="Teléfono Móvil"
              required
              error={errors.telefono_movil}
            >
              <input
                id="emp-telefono"
                type="tel"
                placeholder="Ej. +591 71234001"
                value={form.telefono_movil}
                onChange={(e) => updateField('telefono_movil', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField id="emp-estado" label="Estado Laboral">
              <select
                id="emp-estado"
                value={form.estado_laboral}
                onChange={(e) => updateField('estado_laboral', e.target.value)}
                className={inputClassName}
              >
                <option value="Activo">Activo</option>
                <option value="Suspendido">Suspendido</option>
                <option value="Baja">Baja</option>
              </select>
            </FormField>

            <FormField
              id="emp-emergencia-nombre"
              label="Contacto de Emergencia"
              required
              error={errors.contacto_emergencia_nombre}
            >
              <input
                id="emp-emergencia-nombre"
                type="text"
                placeholder="Ej. Jorge Mamani"
                value={form.contacto_emergencia_nombre}
                onChange={(e) => updateField('contacto_emergencia_nombre', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="emp-emergencia-tel"
              label="Teléfono de Emergencia"
              required
              error={errors.contacto_emergencia_telefono}
            >
              <input
                id="emp-emergencia-tel"
                type="tel"
                placeholder="Ej. +591 71234099"
                value={form.contacto_emergencia_telefono}
                onChange={(e) => updateField('contacto_emergencia_telefono', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField id="emp-banco" label="Banco" required error={errors.banco_nombre}>
              <input
                id="emp-banco"
                type="text"
                placeholder="Ej. Banco Mercantil Santa Cruz"
                value={form.banco_nombre}
                onChange={(e) => updateField('banco_nombre', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField
              id="emp-cuenta"
              label="Número de Cuenta Bancaria"
              required
              error={errors.numero_cuenta_bancaria}
            >
              <input
                id="emp-cuenta"
                type="text"
                placeholder="Ej. 4011223301"
                value={form.numero_cuenta_bancaria}
                onChange={(e) => updateField('numero_cuenta_bancaria', e.target.value)}
                className={inputClassName}
              />
            </FormField>

            <FormField id="emp-sede" label="Sede (Oficina)">
              <select
                id="emp-sede"
                value={form.sede_id}
                onChange={(e) => updateField('sede_id', e.target.value)}
                className={inputClassName}
              >
                <option value="">Seleccione una sede</option>
                {sedesOptions.map((sede) => {
                  const sedeId = getEntityId(sede, 'sede_id')
                  return (
                    <option key={sedeId} value={sedeId}>
                      {sede.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="emp-departamento" label="Departamento">
              <select
                id="emp-departamento"
                value={form.departamento_id}
                onChange={(e) => updateField('departamento_id', e.target.value)}
                className={inputClassName}
              >
                <option value="">Seleccione un departamento</option>
                {departamentosOptions.map((dept) => {
                  const deptId = getEntityId(dept, 'departamento_id')
                  return (
                    <option key={deptId} value={deptId}>
                      {dept.nombre}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="emp-cargo" label="Cargo">
              <select
                id="emp-cargo"
                value={form.cargo_id}
                onChange={(e) => updateField('cargo_id', e.target.value)}
                className={inputClassName}
              >
                <option value="">Seleccione un cargo</option>
                {cargosOptions.map((cargo) => {
                  const cargoId = getEntityId(cargo, 'cargo_id')
                  return (
                    <option key={cargoId} value={cargoId}>
                      {cargo.nombre}
                    </option>
                  )
                })}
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
              {submitting ? 'Guardando...' : 'Guardar Empleado'}
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={handleUpdateBanco}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="w-20">
              <FormField id="emp-upd-id" label="ID">
                <input
                  id="emp-upd-id"
                  type="number"
                  min={1}
                  value={updateForm.id}
                  onChange={(e) => setUpdateForm({ ...updateForm, id: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="flex-1 min-w-36">
              <FormField id="emp-upd-banco" label="Nuevo Banco">
                <input
                  id="emp-upd-banco"
                  type="text"
                  placeholder="Ej. Banco Unión"
                  value={updateForm.banco_nombre}
                  onChange={(e) => setUpdateForm({ ...updateForm, banco_nombre: e.target.value })}
                  className={inputClassName}
                />
              </FormField>
            </div>
            <div className="flex-1 min-w-36">
              <FormField id="emp-upd-cuenta" label="Nueva Cuenta">
                <input
                  id="emp-upd-cuenta"
                  type="text"
                  placeholder="Ej. 100200300"
                  value={updateForm.numero_cuenta_bancaria}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, numero_cuenta_bancaria: e.target.value })
                  }
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Actualizar Banco
            </button>
          </form>

          <form
            onSubmit={handleDeleteEmpleado}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-blue-200 bg-white p-4 shadow-xs"
          >
            <div className="flex-1">
              <FormField id="emp-del-id" label="Eliminar Empleado (ID)">
                <input
                  id="emp-del-id"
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
          onSubmit={handleUpdateEmpleado}
          className="rounded-lg border border-blue-200 bg-white p-6 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-blue-950">Editar Empleado</h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="edit-emp-select" label="Empleado a Editar" required>
              <select
                id="edit-emp-select"
                value={editId}
                onChange={(e) => handleSelectEditEmpleado(e.target.value)}
                className={inputClassName}
              >
                <option value="">Seleccione un empleado</option>
                {empleados.map((emp, index) => {
                  const id = getEntityId(emp, 'empleado_id')
                  return (
                    <option key={id || `edit-emp-${index}`} value={id}>
                      #{id} - {getEmpleadoNombre(emp)}
                    </option>
                  )
                })}
              </select>
            </FormField>

            <FormField id="edit-tipo-doc" label="Tipo de Documento">
              <select
                id="edit-tipo-doc"
                value={editForm.tipo_documento}
                onChange={(e) => setEditForm((prev) => ({ ...prev, tipo_documento: e.target.value }))}
                className={inputClassName}
              >
                <option value="CI">CI</option>
                <option value="Pasaporte">Pasaporte</option>
                <option value="CE">Carnet de Extranjería</option>
              </select>
            </FormField>

            <FormField id="edit-num-doc" label="Número de Documento">
              <input
                id="edit-num-doc"
                type="text"
                value={editForm.numero_documento}
                onChange={(e) => setEditForm((prev) => ({ ...prev, numero_documento: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-nombres" label="Nombres" required>
              <input
                id="edit-nombres"
                type="text"
                value={editForm.nombres}
                onChange={(e) => setEditForm((prev) => ({ ...prev, nombres: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-primer-ap" label="Primer Apellido" required>
              <input
                id="edit-primer-ap"
                type="text"
                value={editForm.primer_apellido}
                onChange={(e) => setEditForm((prev) => ({ ...prev, primer_apellido: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-segundo-ap" label="Segundo Apellido">
              <input
                id="edit-segundo-ap"
                type="text"
                value={editForm.segundo_apellido}
                onChange={(e) => setEditForm((prev) => ({ ...prev, segundo_apellido: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-fecha-nac" label="Fecha de Nacimiento" required>
              <input
                id="edit-fecha-nac"
                type="date"
                value={editForm.fecha_nacimiento}
                onChange={(e) => setEditForm((prev) => ({ ...prev, fecha_nacimiento: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-correo" label="Correo Corporativo">
              <input
                id="edit-correo"
                type="email"
                value={editForm.correo_corporativo}
                onChange={(e) => setEditForm((prev) => ({ ...prev, correo_corporativo: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-telefono" label="Teléfono Móvil">
              <input
                id="edit-telefono"
                type="tel"
                value={editForm.telefono_movil}
                onChange={(e) => setEditForm((prev) => ({ ...prev, telefono_movil: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-estado" label="Estado Laboral">
              <select
                id="edit-estado"
                value={editForm.estado_laboral}
                onChange={(e) => setEditForm((prev) => ({ ...prev, estado_laboral: e.target.value }))}
                className={inputClassName}
              >
                <option value="Activo">Activo</option>
                <option value="Suspendido">Suspendido</option>
                <option value="Baja">Baja</option>
              </select>
            </FormField>

            <FormField id="edit-emerg-nom" label="Contacto de Emergencia">
              <input
                id="edit-emerg-nom"
                type="text"
                value={editForm.contacto_emergencia_nombre}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, contacto_emergencia_nombre: e.target.value }))
                }
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-emerg-tel" label="Teléfono de Emergencia">
              <input
                id="edit-emerg-tel"
                type="tel"
                value={editForm.contacto_emergencia_telefono}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, contacto_emergencia_telefono: e.target.value }))
                }
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-banco" label="Banco">
              <input
                id="edit-banco"
                type="text"
                value={editForm.banco_nombre}
                onChange={(e) => setEditForm((prev) => ({ ...prev, banco_nombre: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <FormField id="edit-cuenta" label="Número de Cuenta Bancaria">
              <input
                id="edit-cuenta"
                type="text"
                value={editForm.numero_cuenta_bancaria}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, numero_cuenta_bancaria: e.target.value }))
                }
                className={inputClassName}
              />
            </FormField>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              Actualizar Empleado
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-lg border border-blue-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-6 py-3">
            <h2 className="text-sm font-semibold text-blue-950">Empleados Registrados</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              {empleados.length}
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-center text-sm text-slate-500">Cargando empleados...</p>
          ) : (
            <HrDataTable
              data={tableData}
              columns={columns}
              emptyMessage="No hay empleados registrados todavía."
              itemLabel="empleados"
            />
          )}
        </div>
      </div>
    </PageShell>
  )
}
