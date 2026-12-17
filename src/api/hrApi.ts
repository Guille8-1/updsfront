import type { Cargo, Departamento, Empleado, Rol, Sede } from '../types/hr'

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

export const hrApi = {
  getEmpleados: () => request<Empleado[]>('/empleados'),
  createEmpleado: (data: Omit<Empleado, 'id'>) =>
    request<Record<string, unknown>>('/empleados', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getCargos: () => request<Cargo[]>('/cargos'),
  createCargo: (data: Omit<Cargo, 'id'>) =>
    request<Record<string, unknown>>('/cargos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getDepartamentos: () => request<Departamento[]>('/departamentos'),
  createDepartamento: (data: Omit<Departamento, 'id' | 'modificadoEn'>) =>
    request<Record<string, unknown>>('/departamentos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getRoles: () => request<Rol[]>('/roles'),
  createRol: (data: Omit<Rol, 'id'>) =>
    request<Record<string, unknown>>('/roles', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getSedes: () => request<Sede[]>('/sedes'),
  createSede: (data: Omit<Sede, 'id'>) =>
    request<Record<string, unknown>>('/sedes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}
