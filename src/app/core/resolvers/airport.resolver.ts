// ============================================================
// CORE / RESOLVERS / airport.resolver.ts
// ============================================================
// Resolver funcional que PRECARGA el aeropuerto antes de activar
// la ruta de detalle. El componente nunca recibe un aeropuerto undefined.
//
// DIFERENCIA GUARD vs RESOLVER:
//   Guard  (canActivate) → decide SI se puede navegar (boolean/UrlTree)
//   Resolver (resolve)   → decide CON QUÉ DATOS se navega (precarga datos)
//
// FLUJO CON AMBOS:
//   Usuario navega a /airports/BCN
//     → airportExistsGuard: ¿existe BCN? Sí → continuar
//     → airportResolver: carga Airport{BCN} → inyecta en la ruta
//     → AirportDetailComponent se activa YA CON el aeropuerto precargado
//
// MALO (sin resolver):
//   El componente se activa, muestra spinner, hace la petición, etc.
//   → Flash of empty content, lógica de carga en el componente.
//
// BUENO (con resolver):
//   El componente se activa directamente con los datos. Sin spinner inicial.
//   La lógica de carga está en el resolver, no en el componente.
//
// ResolveFn<T>: tipo funcional de Angular 14+ (equivale a la clase Resolve<T>).
// ============================================================

import { inject } from '@angular/core';
import { ResolveFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AirportDataService } from '../services/airport-data.service';
import { Airport } from '../models/airport.model';

/**
 * Resolver funcional: precarga el Airport antes de activar la ruta.
 *
 * El resultado queda disponible en el componente vía:
 *   - ActivatedRoute.snapshot.data['airport']  (acceso directo)
 *   - @Input() airport: Airport  (con withComponentInputBinding())
 */
export const airportResolver: ResolveFn<Airport | null> = (route) => {
  const airportService = inject(AirportDataService);
  const router = inject(Router);

  const code = route.paramMap.get('code') ?? '';

  return airportService.getAirportByCode(code).pipe(
    // getAirportByCode puede emitir undefined (Array.find sin resultado) → normalizamos a null
    map((airport) => airport ?? null),
    // Si getAirportByCode falla (error de red, Stubby caído)
    catchError(() => {
      router.navigate(['/airports']);
      return of(null); // El componente recibe null y puede manejar el caso
    })
  );
};
