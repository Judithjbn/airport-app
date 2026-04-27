// ============================================================
// CORE / GUARDS / auth.guard.ts
// ============================================================
// Guard funcional que protege las rutas que requieren autenticación.
// Complementa al airportExistsGuard: primero verificamos que el
// usuario está autenticado, luego que el aeropuerto existe.
//
// ORDEN DE GUARDS EN LA RUTA:
//   canActivate: [authGuard, airportExistsGuard]
//   → Se evalúan en orden. Si authGuard falla, airportExistsGuard no se ejecuta.
// ============================================================

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard funcional de autenticación.
 * Verifica que el usuario tiene sesión activa antes de activar la ruta.
 *
 * Usa computed() del AuthService: isAuthenticated es un Signal derivado,
 * su lectura aquí es síncrona y reactiva.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // isAuthenticated es un computed() Signal: se lee con ()
  if (authService.isAuthenticated()) {
    return true; // Usuario autenticado → permitir
  }

  // No autenticado → redirigir al login con UrlTree
  // BUENA PRÁCTICA: UrlTree en lugar de router.navigate() → más testeable
  return router.createUrlTree(['/login']);
};
