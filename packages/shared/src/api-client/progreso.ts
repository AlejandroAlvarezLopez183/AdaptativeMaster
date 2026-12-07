import { apiFetch } from './index';
import { DashboardProgresoResponse } from '../types/api';

const getLocalTzOffset = (): number =>
  typeof Date !== 'undefined' ? new Date().getTimezoneOffset() : 0;

export const progresoClient = {
  getResumen: (token: string) => {
    const tzOffset = getLocalTzOffset();
    return apiFetch<DashboardProgresoResponse>(`/progreso/dashboard?tz_offset=${tzOffset}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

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
      body: JSON.stringify({ ...(options || {}), tz_offset: getLocalTzOffset() })
    })
};
