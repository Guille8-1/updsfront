export interface Cargo {
  id: number
  nombre: string
  nivel_jerarquico: number
  salario_actual: number
  status: number
}

export interface Departamento {
  id: number
  nombre: string
  descripcion: string
  usuario: string
  status: number
  modificadoEn: string | null
}

export interface Empleado {
  id: number
  tipo_documento: string
  numero_documento: string
  nombres: string
  primer_apellido: string
  segundo_apellido: string
  fecha_nacimiento: string
  correo_corporativo: string
  telefono_movil: string
  contacto_emergencia_nombre: string
  contacto_emergencia_telefono: string
  estado_laboral: string
  banco_nombre: string
  numero_cuenta_bancaria: string
  usuario: string
  sede_id: string
  departamento_id: string
  cargo_id: string
  rol_id: string
  rol_nombre: string
}

export interface Rol {
  id: number
  nombre: string
  descripcion: string
  usuario: string
  modificadoEn?: string | null
}

export interface Sede {
  id: number
  nombre: string
  ciudad: string
  direccion: string
  zona_horaria: string
  empleado_id: number
  usuario: string
  status: number
}

export interface SaldoVacacion {
  id: number
  empleado_id: number
  anio_periodo: number
  dias_ganados: number
  dias_tomados: number
  dias_disponibles?: number
  usuario?: string
  modificadoEn?: string | null
}

export interface SolicitudAusencia {
  id: number
  empleado_id: number
  tipo_ausencia: string
  fecha_inicio: string
  fecha_fin: string
  dias_totales: number
  estado: string
  usuario?: string
  modificadoEn?: string | null
}

export interface TurnoHorario {
  id: number
  nombre: string
  hora_entrada: string
  hora_salida: string
  minutos_tolerancia: number
  dias_laborales: string
  empleado_id: number
  usuario?: string
  modificadoEn?: string | null
}

export interface Asistencia {
  id: number
  empleado_id: number
  fecha: string
  hora_entrada_real: string
  hora_salida_real: string | null
  minutos_retraso: number
  horas_extra: number
  estado: string
  usuario?: string
}

export interface ContratoHistorial {
  id: number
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
}

export interface DocumentoEmpleado {
  id: number
  empleado_id: number
  tipo_documento: string
  nombre_archivo: string
  url_almacenamiento: string
  fecha_subida: string
  fecha_vencimiento: string | null
  usuario?: string
}

export interface ReciboNomina {
  id: number
  empleado_id: number
  total_ingresos: number
  total_deducciones: number
  neto_pagar: number
  fecha_pago: string
  usuario?: string
}

export interface ReciboDetalle {
  id: number
  recibo_id: number
  cantidad: number
  monto_calculado: number
  usuario?: string
}

export interface UsuarioSistema {
  id: number
  empleado_id: number
  rol_id: number
  password_hash: string
  mfa_activo: boolean
  ultimo_acceso?: string | null
  bloqueado: boolean
  usuario?: string
}
