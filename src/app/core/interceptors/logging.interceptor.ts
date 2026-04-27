// ============================================================
// CORE / INTERCEPTORS / logging.interceptor.ts
// ============================================================
// Interceptor funcional de logging HTTP.
// Registra cada petición (URL, método, duración, estado de respuesta).
//
// BUENA PRÁCTICA: un interceptor por responsabilidad.
// MALO: meter el logging dentro del auth.interceptor o del error.interceptor.
// BUENO: tres interceptores pequeños y enfocados, registrados en cadena.
//
// OPERADORES RxJS usados aquí:
//   - tap()      → efecto secundario sin alterar el stream
//   - finalize() → se ejecuta siempre al completar (éxito O error)
// ============================================================

import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { tap, finalize } from 'rxjs/operators';

/**
 * Interceptor de logging: registra en consola cada petición HTTP.
 *
 * - tap(HttpSentEvent) → cuando la petición sale
 * - tap(HttpResponse) → cuando llega la respuesta exitosa
 * - finalize()        → siempre al terminar (éxito o error), mide duración
 */
export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
  const startTime = Date.now();

  // Solo logueamos en desarrollo (evitar ruido en producción)
  // En un proyecto real: inject(EnvironmentToken) para saber el entorno.
  const isDev = !req.url.includes('production');

  if (isDev) {
    console.group(`🌐 HTTP ${req.method} → ${req.url}`);
    console.log('Headers:', req.headers.keys());
    if (req.body) console.log('Body:', req.body);
  }

  return next(req).pipe(
    // tap() → reaccionar a eventos del stream sin modificarlos.
    // MALO: suscribirse dentro del interceptor → memory leaks.
    // BUENO: tap() es un operador declarativo dentro del pipeline.
    tap({
      next: (event) => {
        if (isDev && event instanceof HttpResponse) {
          const duration = Date.now() - startTime;
          console.log(`✅ ${event.status} en ${duration}ms`);
        }
      },
      error: (err) => {
        if (isDev) {
          const duration = Date.now() - startTime;
          console.error(`❌ Error ${err.status ?? 'network'} en ${duration}ms`, err.message);
        }
      },
    }),

    // finalize() → se ejecuta SIEMPRE al completar el observable,
    // tanto si terminó bien como si lanzó error.
    // Útil para cerrar spinners, limpiar recursos, etc.
    finalize(() => {
      if (isDev) {
        console.groupEnd();
      }
    })
  );
};
