// ============================================================
// APP / APP.CONFIG.TS  (REFACTORIZADO)
// ============================================================
// AÑADIDO: loggingInterceptor en la cadena de interceptores.
// ORDEN DE INTERCEPTORES (se ejecutan en este orden en las requests,
// en ORDEN INVERSO en las responses):
//
//   Request:  loggingInterceptor → authInterceptor → errorInterceptor → HTTP
//   Response: HTTP → errorInterceptor → authInterceptor → loggingInterceptor
//
// MALO: un solo interceptor que hace todo (logging + auth + errores).
// BUENO: un interceptor por responsabilidad, encadenados en orden.
// ============================================================

import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withViewTransitions,
} from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { APP_ROUTES } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { loggingInterceptor } from './core/interceptors/logging.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),

    provideRouter(
      APP_ROUTES,
      withComponentInputBinding(),
      withViewTransitions()
    ),

    // Interceptores en orden: logging → auth → error
    // Las requests pasan en este orden; las responses en orden inverso.
    provideHttpClient(
      withInterceptors([
        loggingInterceptor, // 1. Loguea la petición y mide duración
        authInterceptor,    // 2. Añade token Bearer si es /api/
        errorInterceptor,   // 3. Normaliza errores HTTP (401, 500, etc.)
      ])
    ),
  ],
};
