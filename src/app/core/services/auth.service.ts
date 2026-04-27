// ============================================================
// CORE / SERVICES / auth.service.ts
// ============================================================
// Servicio de autenticación: gestiona el token y el estado de sesión.
//
// ANTES (auth.interceptor.ts hacía esto directamente):
//   const token = localStorage.getItem('auth_token'); // Acoplado a localStorage
//   → Imposible testear, lógica de negocio en un interceptor (mezcla de capas).
//
// AHORA: el interceptor inyecta AuthService y le pregunta por el token.
// El servicio encapsula CÓMO se guarda/obtiene el token.
// ============================================================

import { Injectable, signal, computed } from '@angular/core';

// Token fijo para desarrollo con Stubby.
// En producción vendría de un endpoint POST /api/auth/login.
const STUBBY_DEV_TOKEN = 'stubby-dev-token-2024';
const TOKEN_KEY = 'auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  // ── Estado privado con Signal ────────────────────────────────
  // Signal en lugar de BehaviorSubject para estado simple sin pipes RxJS.
  private readonly _token = signal<string | null>(this._loadTokenFromStorage());

  // ── Señales de solo lectura para consumidores ────────────────
  readonly token = this._token.asReadonly();

  // computed(): derivado reactivo. Se recalcula cuando cambia _token.
  readonly isAuthenticated = computed(() => this._token() !== null);

  // ── Métodos de acción ────────────────────────────────────────

  /**
   * Simula el login: en un proyecto real haría POST /api/auth/login.
   * Aquí simplemente establece el token de desarrollo para Stubby.
   */
  login(): void {
    const token = STUBBY_DEV_TOKEN;
    localStorage.setItem(TOKEN_KEY, token); // Persistir para recargas
    this._token.set(token);
  }

  /** Cierra sesión: elimina el token del estado y del storage. */
  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this._token.set(null);
  }

  /** Lee el token actual (para el interceptor). */
  getToken(): string | null {
    return this._token();
  }

  // ── Privado: inicialización ──────────────────────────────────

  /** Carga el token desde localStorage al arrancar la app (persistencia de sesión). */
  private _loadTokenFromStorage(): string | null {
    // Solo en browser (SSR-safe)
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  }
}
