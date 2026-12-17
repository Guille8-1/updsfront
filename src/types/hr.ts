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
