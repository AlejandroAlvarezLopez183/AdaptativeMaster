import { apiFetch } from './index';
import { RutasResponse, RutaDetalle, TutorChatRequest, TutorChatResponse, TutorConversacionResumen, ExamenLeccionResponse, MinijuegoLeccionResponse, ExpandirRutaResponse, LeccionPreviewItem, RutaPreviewResponse } from '../types/api';

export const iaClient = {
  getRutas: (token: string) => 
    apiFetch<RutasResponse>('/ia/rutas', {
      headers: { Authorization: `Bearer ${token}` }
    }),

  getRutaDetalle: (rutaId: string, token: string) => 
    apiFetch<RutaDetalle>(`/ia/rutas/${rutaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    }),

  getLeccion: (leccionId: string, token: string) =>
    apiFetch<any>(`/ia/lecciones/${leccionId}`, {
      headers: { Authorization: `Bearer ${token}` }
    }),

  generarContenidoLeccion: (leccionId: string, token: string) =>
    apiFetch<any>(`/ia/lecciones/${leccionId}/generar_contenido`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }),

  generarExamenLeccion: (leccionId: string, token: string) =>
    apiFetch<ExamenLeccionResponse>(`/ia/lecciones/${leccionId}/examen`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }),

  generarMinijuegoLeccion: (leccionId: string, token: string) =>
    apiFetch<MinijuegoLeccionResponse>(`/ia/lecciones/${leccionId}/minijuego`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }),


  getConversacionesTutor: (token: string) =>
    apiFetch<TutorConversacionResumen[]>('/ia/tutor/conversaciones', {
      headers: { Authorization: `Bearer ${token}` }
    }),

  getHistorialChat: (leccionId: string, token: string) =>
    apiFetch<TutorChatResponse[]>(`/ia/lecciones/${leccionId}/mensajes`, {
      headers: { Authorization: `Bearer ${token}` }
    }),

  eliminarHistorialChat: (leccionId: string, token: string) =>
    apiFetch<{ message: string }>(`/ia/lecciones/${leccionId}/mensajes`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }),

  chatTutor: (leccionId: string, data: { text: string }, token: string) => 
    apiFetch<TutorChatResponse>(`/ia/lecciones/${leccionId}/tutor`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify(data)
    }),

  crearRuta: (data: {
    tema: string;
    nivel_objetivo: string;
    tiempo?: string;
    objetivo?: string;
    estilo_aprendizaje?: string;
    tono_tutor?: string;
  }, token: string) =>
    apiFetch<any>('/ia/rutas', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    }),

  previsualizarRuta: (data: {
    tema: string;
    nivel_objetivo: string;
    tiempo?: string;
    objetivo?: string;
    estilo_aprendizaje?: string;
    tono_tutor?: string;
  }, token: string) =>
    apiFetch<RutaPreviewResponse>('/ia/rutas/preview', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    }),

  confirmarRuta: (data: {
    tema: string;
    nivel_objetivo: string;
    lecciones: LeccionPreviewItem[];
  }, token: string) =>
    apiFetch<any>('/ia/rutas/confirmar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    }),

  eliminarRuta: (rutaId: string, token: string) =>
    apiFetch<{ message: string }>(`/ia/rutas/${rutaId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }),

  expandirRuta: (rutaId: string, enfoque: string | undefined, token: string) =>
    apiFetch<ExpandirRutaResponse>(`/ia/rutas/${rutaId}/expandir`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ enfoque: enfoque?.trim() || null })
    }),
};
