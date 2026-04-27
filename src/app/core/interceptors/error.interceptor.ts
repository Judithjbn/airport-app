// ============================================================
// CORE / INTERCEPTORS / error.interceptor.ts
// ============================================================
// MALO (antes): cada servicio tenía su catchError con mensajes distintos.
// BUENO (ahora): UN único punto donde se normalizan todos los errores HTTP.
// En 401: llama a AuthService.logout() para limpiar el estado y redirige.
// ============================================================

import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService); // ← Ahora limpia el token correctamente

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let userMessage = 'Ha ocurrido un error inesperado.';

      switch (error.status) {
        case 0:
          userMessage = 'No se pudo conectar con el servidor. Comprueba tu conexión.';
          break;
        case 401:
          // MALO (antes): solo router.navigate() sin limpiar estado.
          // BUENO (ahora): logout() limpia Signal + localStorage, luego navega.
          userMessage = 'Sesión expirada. Por favor, inicia sesión de nuevo.';
          authService.logout();
          router.navigate(['/login']);
          break;
        case 403:
          userMessage = 'No tienes permisos para realizar esta acción.';
          break;
        case 404:
          userMessage = 'El recurso solicitado no fue encontrado.';
          break;
        case 429:
          userMessage = 'Demasiadas peticiones. Espera unos segundos antes de reintentar.';
          break;
        case 500:
        case 503:
          userMessage = 'Error en el servidor. Por favor, inténtalo más tarde.';
          break;
      }

      return throwError(() => new Error(userMessage));
    })
  );
};
