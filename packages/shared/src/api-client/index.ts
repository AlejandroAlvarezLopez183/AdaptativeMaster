// Cliente de API compartido — configurar base URL y helpers de fetch aquí,
// para que web y mobile usen exactamente la misma lógica de llamadas al backend.

// En Vite, process.env no existe (usa import.meta.env), así que para compatibilidad
// con el package compartido proveeremos un default fuerte para dev.
const getBaseUrl = () => {
    if (typeof process !== "undefined" && process.env && process.env.API_BASE_URL) {
        return process.env.API_BASE_URL;
    }
    // TODO: En prod, usar url de prod. 
    return "http://localhost:8000/api";
}

const API_BASE_URL = getBaseUrl();

export function getWsBaseUrl(): string {
  if (typeof window !== "undefined" && window.location) {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname;
    // En desarrollo local el backend escucha en el puerto 8000
    const port = window.location.port === "5173" ? "8000" : window.location.port;
    return `${proto}//${host}${port ? `:${port}` : ""}/api`;
  }
  return API_BASE_URL.replace(/^http/, "ws");
}

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, options);
  if (!res.ok) {
    if (res.status === 401 && !path.includes('/usuarios/login') && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `API error: ${res.status}`);
  }
  return res.json();
}

export * from './auth';
export * from './ia';
export * from './progreso';
export * from './sesiones';
