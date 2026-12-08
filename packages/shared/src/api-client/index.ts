// Cliente de API compartido — configurar base URL y helpers de fetch aquí,
// para que web y mobile usen exactamente la misma lógica de llamadas al backend.

// En Vite, process.env no existe (usa import.meta.env), así que para compatibilidad
// con el package compartido proveeremos un default fuerte para dev.
const normalizeApiUrl = (rawUrl: string): string => {
    const trimmed = rawUrl.trim().replace(/\/+$/, "");
    return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
};

const getEnvApiUrl = (): string | null => {
    const viteEnv = (import.meta as any)?.env?.VITE_API_URL;
    if (typeof viteEnv === "string" && viteEnv.trim()) {
        return normalizeApiUrl(viteEnv);
    }
    if (typeof process !== "undefined" && process.env && process.env.API_BASE_URL) {
        return normalizeApiUrl(process.env.API_BASE_URL);
    }
    return null;
};

const getBaseUrl = () => {
    const envUrl = getEnvApiUrl();
    if (envUrl) {
        return envUrl;
    }
    if (typeof window !== "undefined" && window.location) {
        const { protocol, hostname, port } = window.location;
        if (port === "5173" || port === "4173") {
            return `${protocol}//${hostname}:8000/api`;
        }
        return `${protocol}//${hostname}${port ? `:${port}` : ""}/api`;
    }
    return "http://localhost:8000/api";
}

const API_BASE_URL = getBaseUrl();

export function getWsBaseUrl(): string {
  const envUrl = getEnvApiUrl();
  if (envUrl) {
    return envUrl.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:");
  }
  if (typeof window !== "undefined" && window.location) {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname;
    const port =
      window.location.port === "5173" || window.location.port === "4173"
        ? "8000"
        : window.location.port;
    return `${proto}//${host}${port ? `:${port}` : ""}/api`;
  }
  return API_BASE_URL.replace(/^http/, "ws");
}

function formatApiErrorDetail(detail: any, status: number): string {
  if (!detail) return `Error de conexión (HTTP ${status})`;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const msgs = detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item.msg === "string") {
          const campo = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "";
          const raw = item.msg;
          if (raw.toLowerCase().includes("at least 6 characters")) {
            return "La contraseña debe tener al menos 6 caracteres.";
          }
          if (raw.toLowerCase().includes("valid email")) {
            return "Ingresa un correo electrónico válido.";
          }
          return campo ? `${campo}: ${raw}` : raw;
        }
        return "";
      })
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(" ");
  }
  if (typeof detail === "object" && typeof detail.message === "string") {
    return detail.message;
  }
  return `Error en la solicitud (HTTP ${status})`;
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
    throw new Error(formatApiErrorDetail(errorData.detail, res.status));
  }
  return res.json();
}

export * from './auth';
export * from './ia';
export * from './progreso';
export * from './sesiones';
