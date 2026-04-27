// ============================================================
// CORE / INTERCEPTORS / auth.interceptor.ts
// ============================================================
// Interceptor funcional que adjunta el token Bearer a todas las
// peticiones que van a nuestra API (Stubby o producción).
//
// MALO (versión anterior):
//   const token = localStorage.getItem('auth_token');
//   → Lógica de storage en el interceptor = mezcla de capas.
//   → Imposible de testear (acoplado a localStorage directamente).
//
// BUENO (ahora):
//   Inyecta AuthService con inject() → el servicio encapsula
//   cómo y dónde se guarda el token. El interceptor solo pregunta.
//
// PATRÓN: Solo adjunta token a peticiones a NUESTRA API (/api/).
// Las llamadas a OpenSky van sin token (API pública).
// ============================================================

import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Interceptor funcional de autenticación.
 *
 * Flujo:
 *  1. ¿La URL empieza por /api/ ? → es nuestra API (Stubby/backend)
 *  2. ¿Hay token en AuthService? → clonar request con Authorization header
 *  3. Resto de URLs (OpenSky, etc.) → pasar sin modificar
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // inject() funciona en interceptores funcionales (sin constructor).
  // MALO: new AuthService() → no usa el sistema de DI de Angular.
  // BUENO: inject(AuthService) → singleton gestionado por Angular.
  const authService = inject(AuthService);

  // Solo interceptamos peticiones a nuestra propia API.
  // OpenSky y otras APIs externas van sin nuestro token.
  const isOurApi = req.url.includes('/api/');

  if (!isOurApi) {
    return next(req); // Pasar sin tocar
  }

  const token = authService.getToken();

  if (!token) {
    // Sin sesión → pasar sin token (el error.interceptor capturará el 401)
    return next(req);
  }

  // CLAVE: req.clone() crea una NUEVA request inmutable con el header añadido.
  // NUNCA mutar req directamente → las HttpRequest son inmutables en Angular.
  const authenticatedReq = req.clone({
    headers: req.headers.set('Authorization', `Bearer ${token}`),
  });

  return next(authenticatedReq);
};
