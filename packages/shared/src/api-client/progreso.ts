import { apiFetch } from './index';
import { DashboardProgresoResponse } from '../types/api';

export const progresoClient = {
  getResumen: (token: string) => 
    apiFetch<DashboardProgresoResponse>('/progreso/dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    }),

  completarLeccion: (
    leccionId: string,
    token: string,
    options?: { puntaje?: number; xp?: number }
  ) =>
    apiFetch<any>(`/progreso/leccion/${leccionId}/completar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(options || {})
    })
};
