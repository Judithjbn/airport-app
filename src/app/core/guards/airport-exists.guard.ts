// ============================================================
// CORE / GUARDS / airport-exists.guard.ts
// ============================================================
// Guard FUNCIONAL (Angular 14+) para proteger la ruta de detalle.
// Verifica que el código de aeropuerto en la URL corresponde a un
// aeropuerto válido antes de activar el componente.
//
// MALO (antes - clase):
//   @Injectable() export class AirportExistsGuard implements CanActivate {
//     canActivate(route: ActivatedRouteSnapshot): boolean { ... }
//   }
// BUENO (ahora - función):
//   export const airportExistsGuard: CanActivateFn = (route) => { ... }
//   → Registrable directamente en las rutas sin necesidad de providers.
// ============================================================

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, catchError, of } from 'rxjs';
import { AirportDataService } from '../services/airport-data.service';

/**
 * Guard funcional que valida la existencia del aeropuerto antes de
 * activar la ruta de detalle (/airports/:code).
 *
 * Retorna Observable<boolean | UrlTree>:
 *   - true → permite la navegación
 *   - UrlTree → redirige (más limpio que router.navigate() dentro del guard)
 */
export const airportExistsGuard: CanActivateFn = (route) => {
  // inject() es la forma moderna dentro de funciones de guarda.
  const airportService = inject(AirportDataService);
  const router = inject(Router);

  // El código viene del parámetro de ruta (:code)
  const code = route.paramMap.get('code');

  if (!code) {
    // Sin código en la URL → redirigir a la lista
    return router.createUrlTree(['/airports']);
  }

  return airportService.getAirportByCode(code).pipe(
    map((airport) => {
      if (airport) {
        // Aeropuerto encontrado → permitir acceso
        return true;
      }
      // No encontrado → redirigir a lista (con UrlTree, no navigate)
      return router.createUrlTree(['/airports']);
    }),
    catchError(() => {
      // Error en el servicio → redirigir a lista de forma segura
      return of(router.createUrlTree(['/airports']));
    })
  );
};
