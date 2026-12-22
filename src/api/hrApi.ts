import type {
  Asistencia,
  Cargo,
  ContratoHistorial,
  Departamento,
  DocumentoEmpleado,
  Empleado,
  ReciboDetalle,
  ReciboNomina,
  Rol,
  SaldoVacacion,
  Sede,
  SolicitudAusencia,
  TurnoHorario,
  UsuarioSistema,
} from '../types/hr'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5177/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Error HTTP ${response.status}`)
  }

  return response.json() as Promise<T>
}

export function getEntityId(item: object, ...preferredKeys: string[]): string {
  const record = item as Record<string, unknown>
  const candidateKeys = [
    ...preferredKeys,
    'id',
    'Id',
    'ID',
    ...Object.keys(record).filter((k) => /^(id_|.*_id)$/i.test(k)),
  ]
  for (const key of candidateKeys) {
    const val = record[key]
    if (val !== undefined && val !== null && val !== '') {
      return String(val)
    }
  }
  return ''
}

export function getEmpleadoNombre(emp: Empleado): string {
  const raw = emp as unknown as Record<string, unknown>
  const nombres = String(raw.nombres ?? raw.nombre ?? '')
  const primerApellido = String(raw.primer_apellido ?? '')
  const segundoApellido = String(raw.segundo_apellido ?? '')
  return [nombres, primerApellido, segundoApellido].filter(Boolean).join(' ') || `Empleado #${getEntityId(emp, 'empleado_id')}`
}

export const hrApi = {
  // Empleados
  getEmpleados: () => request<Empleado[]>('/empleados'),
  createEmpleado: (data: Omit<Empleado, 'id'>) =>
    request<Record<string, unknown>>('/empleados', { method: 'POST', body: JSON.stringify(data) }),
  updateEmpleado: (id: number, data: Omit<Empleado, 'id' | 'rol_nombre'>) =>
    request<Record<string, unknown>>(`/empleados/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateEmpleadoBanco: (id: number, data: { banco_nombre: string; numero_cuenta_bancaria: string }) =>
    request<Record<string, unknown>>(`/empleados/${id}/banco`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmpleado: (id: number) =>
    request<Record<string, unknown>>(`/empleados/${id}`, { method: 'DELETE' }),

  // Cargos
  getCargos: () => request<Cargo[]>('/cargos'),
  createCargo: (data: Omit<Cargo, 'id'>) =>
    request<Record<string, unknown>>('/cargos', { method: 'POST', body: JSON.stringify(data) }),
  updateCargoSalario: (id: number, data: { salario_actual: number; usuario?: string }) =>
    request<Record<string, unknown>>(`/cargos/${id}/salario`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCargo: (id: number) =>
    request<Record<string, unknown>>(`/cargos/${id}`, { method: 'DELETE' }),

  // Departamentos
  getDepartamentos: () => request<Departamento[]>('/departamentos'),
  createDepartamento: (data: Omit<Departamento, 'id' | 'modificadoEn'>) =>
    request<Record<string, unknown>>('/departamentos', { method: 'POST', body: JSON.stringify(data) }),
  updateDepartamentoDescripcion: (id: number, data: { descripcion: string; usuario?: string }) =>
    request<Record<string, unknown>>(`/departamentos/${id}/descripcion`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDepartamento: (id: number) =>
    request<Record<string, unknown>>(`/departamentos/${id}`, { method: 'DELETE' }),

  // Roles
  getRoles: () => request<Rol[]>('/roles'),
  createRol: (data: Omit<Rol, 'id' | 'modificadoEn'>) =>
    request<Record<string, unknown>>('/roles', { method: 'POST', body: JSON.stringify(data) }),
  updateRol: (
    id: number,
    data: { nombre: string; descripcion: string; usuario: string; status: number },
  ) => request<Record<string, unknown>>(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateRolDescripcion: (id: number, data: { descripcion: string; usuario?: string }) =>
    request<Record<string, unknown>>(`/roles/${id}/descripcion`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRol: (id: number) =>
    request<Record<string, unknown>>(`/roles/${id}`, { method: 'DELETE' }),

  // Sedes
  getSedes: () => request<Sede[]>('/sedes'),
  createSede: (data: Omit<Sede, 'id'>) =>
    request<Record<string, unknown>>('/sedes', { method: 'POST', body: JSON.stringify(data) }),
  updateSedeDireccion: (id: number, data: { direccion: string; usuario?: string }) =>
    request<Record<string, unknown>>(`/sedes/${id}/direccion`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSede: (id: number) =>
    request<Record<string, unknown>>(`/sedes/${id}`, { method: 'DELETE' }),

  // Saldos Vacaciones
  getSaldosVacaciones: () => request<SaldoVacacion[]>('/saldos-vacaciones'),
  createSaldoVacacion: (data: {
    empleado_id: number
    anio_periodo: number
    dias_ganados: number
    dias_tomados: number
    usuario?: string
  }) => request<Record<string, unknown>>('/saldos-vacaciones', { method: 'POST', body: JSON.stringify(data) }),
  updateSaldoVacacionDias: (id: number, data: { dias_tomados: number; usuario?: string }) =>
    request<Record<string, unknown>>(`/saldos-vacaciones/${id}/dias-tomados`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSaldoVacacion: (id: number) =>
    request<Record<string, unknown>>(`/saldos-vacaciones/${id}`, { method: 'DELETE' }),

  // Solicitudes Ausencias
  getSolicitudesAusencias: () => request<SolicitudAusencia[]>('/solicitudes-ausencias'),
  createSolicitudAusencia: (data: {
    empleado_id: number
    tipo_ausencia: string
    fecha_inicio: string
    fecha_fin: string
    dias_totales: number
    estado: string
    usuario?: string
  }) => request<Record<string, unknown>>('/solicitudes-ausencias', { method: 'POST', body: JSON.stringify(data) }),
  updateSolicitudAusenciaEstado: (id: number, data: { estado: string; usuario?: string }) =>
    request<Record<string, unknown>>(`/solicitudes-ausencias/${id}/estado`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSolicitudAusencia: (id: number) =>
    request<Record<string, unknown>>(`/solicitudes-ausencias/${id}`, { method: 'DELETE' }),

  // Turnos Horarios
  getTurnos: () => request<TurnoHorario[]>('/turnos'),
  createTurno: (data: {
    nombre: string
    hora_entrada: string
    hora_salida: string
    minutos_tolerancia: number
    dias_laborales: string
    empleado_id: number
    usuario?: string
  }) => request<Record<string, unknown>>('/turnos', { method: 'POST', body: JSON.stringify(data) }),
  updateTurnoHorario: (
    id: number,
    data: { hora_entrada: string; hora_salida: string; minutos_tolerancia: number; usuario?: string },
  ) => request<Record<string, unknown>>(`/turnos/${id}/horario`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTurno: (id: number) =>
    request<Record<string, unknown>>(`/turnos/${id}`, { method: 'DELETE' }),

  // Asistencias
  getAsistencias: () => request<Asistencia[]>('/asistencias'),
  createAsistencia: (data: {
    empleado_id: number
    fecha: string
    hora_entrada_real: string
    hora_salida_real: string | null
    minutos_retraso: number
    horas_extra: number
    estado: string
    usuario?: string
  }) => request<Record<string, unknown>>('/asistencias', { method: 'POST', body: JSON.stringify(data) }),
  updateAsistenciaSalida: (
    id: number,
    data: { hora_salida_real: string; horas_extra: number; usuario?: string },
  ) => request<Record<string, unknown>>(`/asistencias/${id}/salida`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAsistencia: (id: number) =>
    request<Record<string, unknown>>(`/asistencias/${id}`, { method: 'DELETE' }),

  // Contratos Historial
  getContratos: () => request<ContratoHistorial[]>('/contratos'),
  createContrato: (data: {
    empleado_id: number
    cargo_id: number
    departamento_id: number
    sede_id: number
    tipo_contrato: string
    modalidad: string
    fecha_inicio: string
    fecha_fin: string | null
    es_actual: boolean
    usuario?: string
  }) => request<Record<string, unknown>>('/contratos', { method: 'POST', body: JSON.stringify(data) }),
  updateContratoModalidad: (id: number, data: { modalidad: string; es_actual: boolean; usuario?: string }) =>
    request<Record<string, unknown>>(`/contratos/${id}/modalidad`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteContrato: (id: number) =>
    request<Record<string, unknown>>(`/contratos/${id}`, { method: 'DELETE' }),

  // Documentos Empleado
  getDocumentos: () => request<DocumentoEmpleado[]>('/documentos'),
  createDocumento: (data: {
    empleado_id: number
    tipo_documento: string
    nombre_archivo: string
    url_almacenamiento: string
    fecha_subida: string
    fecha_vencimiento: string | null
    usuario?: string
  }) => request<Record<string, unknown>>('/documentos', { method: 'POST', body: JSON.stringify(data) }),
  updateDocumentoVencimiento: (id: number, data: { fecha_vencimiento: string; usuario?: string }) =>
    request<Record<string, unknown>>(`/documentos/${id}/vencimiento`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDocumento: (id: number) =>
    request<Record<string, unknown>>(`/documentos/${id}`, { method: 'DELETE' }),

  // Recibos Nomina
  getRecibosNomina: () => request<ReciboNomina[]>('/recibos-nomina'),
  createReciboNomina: (data: {
    empleado_id: number
    total_ingresos: number
    total_deducciones: number
    neto_pagar: number
    fecha_pago: string
    usuario?: string
  }) => request<Record<string, unknown>>('/recibos-nomina', { method: 'POST', body: JSON.stringify(data) }),
  updateReciboNominaPago: (id: number, data: { neto_pagar: number; fecha_pago: string; usuario?: string }) =>
    request<Record<string, unknown>>(`/recibos-nomina/${id}/pago`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteReciboNomina: (id: number) =>
    request<Record<string, unknown>>(`/recibos-nomina/${id}`, { method: 'DELETE' }),

  // Recibos Detalle
  getRecibosDetalle: () => request<ReciboDetalle[]>('/recibos-detalle'),
  createReciboDetalle: (data: {
    recibo_id: number
    cantidad: number
    monto_calculado: number
    usuario?: string
  }) => request<Record<string, unknown>>('/recibos-detalle', { method: 'POST', body: JSON.stringify(data) }),
  updateReciboDetalleMonto: (id: number, data: { cantidad: number; monto_calculado: number; usuario?: string }) =>
    request<Record<string, unknown>>(`/recibos-detalle/${id}/monto`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteReciboDetalle: (id: number) =>
    request<Record<string, unknown>>(`/recibos-detalle/${id}`, { method: 'DELETE' }),

  // Usuarios Sistema
  getUsuarios: () => request<UsuarioSistema[]>('/usuarios'),
  createUsuario: (data: {
    empleado_id: number
    rol_id: number
    password_hash: string
    mfa_activo: boolean
    bloqueado: boolean
    usuario?: string
  }) => request<Record<string, unknown>>('/usuarios', { method: 'POST', body: JSON.stringify(data) }),
  updateUsuario: (
    id: number,
    data: {
      empleado_id: number
      rol_id: number
      password_hash?: string
      mfa_activo: boolean
      bloqueado: boolean
      usuario?: string
      status?: boolean
    },
  ) => request<Record<string, unknown>>(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateUsuarioBloqueo: (id: number, data: { bloqueado: boolean; usuario?: string }) =>
    request<Record<string, unknown>>(`/usuarios/${id}/bloqueo`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUsuario: (id: number) =>
    request<Record<string, unknown>>(`/usuarios/${id}`, { method: 'DELETE' }),
}
