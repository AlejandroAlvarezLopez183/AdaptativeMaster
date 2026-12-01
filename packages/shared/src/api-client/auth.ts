import { apiFetch } from "./index";

import { UserResponse } from "../types";

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export const auth = {
  async login(email: string, password: string): Promise<TokenResponse> {
    const formData = new URLSearchParams();
    formData.append("username", email);
    formData.append("password", password);

    return apiFetch<TokenResponse>("/usuarios/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });
  },

  async register(nombre: string, email: string, password: string): Promise<UserResponse> {
    return apiFetch<UserResponse>("/usuarios/registro", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nombre, email, password }),
    });
  },

  getMe: (token: string) => 
    apiFetch<UserResponse>('/usuarios/me', {
      headers: { Authorization: `Bearer ${token}` }
    }),
  updatePerfil: (data: any, token: string) => 
    apiFetch<UserResponse>('/usuarios/perfil', {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify(data)
    }),

  cambiarPassword: (data: { current_password: string; new_password: string }, token: string) =>
    apiFetch<{ message: string }>('/usuarios/cambiar-password', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(data)
    })
};
