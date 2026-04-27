// ============================================================
// CORE / SERVICES / airport-data.service.ts  (REFACTORIZADO)
// ============================================================
// ANTES: of(FAKE_AIRPORTS) — datos síncronos hardcodeados.
// AHORA: HttpClient apuntando a Stubby mock server en localhost:8882.
//        El authInterceptor añade el token automáticamente.
//        shareReplay(1) cachea la respuesta → 1 sola petición HTTP.
//        catchError() → fallback a datos locales si Stubby no levantado.
// ============================================================

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay, catchError, of } from 'rxjs';
import { Airport } from '../models/airport.model';

interface AirportsApiResponse { readonly data: Airport[]; }
interface AirportApiResponse  { readonly data: Airport;   }

const API_BASE = 'http://localhost:8882/api';

@Injectable({ providedIn: 'root' })
export class AirportDataService {
  private readonly http = inject(HttpClient);

  // shareReplay(1): cachea la ultima respuesta, 1 sola peticion HTTP para todos los consumidores.
  // refCount: false → el cache sobrevive aunque nadie este suscrito.
  private readonly _airports$ = this.http
    .get<AirportsApiResponse>(`${API_BASE}/airports`)
    .pipe(
      map((r) => r.data),
      shareReplay({ bufferSize: 1, refCount: false }),
      catchError(() => {
        console.warn('Stubby no disponible. Usando datos de fallback.');
        return of(FALLBACK_AIRPORTS);
      })
    );

  getAirports(): Observable<Airport[]> {
    return this._airports$;
  }

  getAirportByCode(code: string): Observable<Airport | undefined> {
    return this.http
      .get<AirportApiResponse>(`${API_BASE}/airports/${code}`)
      .pipe(
        map((r) => r.data),
        catchError(() =>
          this._airports$.pipe(map((airports) => airports.find((a) => a.code === code)))
        )
      );
  }
}

const FALLBACK_AIRPORTS: Airport[] = [
  {
    name: 'Josep Tarradellas Barcelona Airport',
    code: 'BCN',
    coordinates: { latitude: 41.2983, longitude: 2.08 },
    airspace: {
      code: 'LEBL',
      lowerLimit: { latitude: 41.2646, longitude: 1.9912 },
      upperLimit: { latitude: 41.3262, longitude: 2.1739 },
    },
  },
  {
    name: 'Adolfo Suárez Madrid-Barajas Airport',
    code: 'MAD',
    coordinates: { latitude: 40.4895, longitude: -3.5643 },
    airspace: {
      code: 'LEMD',
      lowerLimit: { latitude: 40.4338, longitude: -3.6433 },
      upperLimit: { latitude: 40.5596, longitude: -3.4785 },
    },
  },
  {
    name: 'Paris-Orly Airport',
    code: 'ORY',
    coordinates: { latitude: 48.7233, longitude: 2.3794 },
    airspace: {
      code: 'LFPO',
      lowerLimit: { latitude: 48.7078, longitude: 2.2999 },
      upperLimit: { latitude: 48.7513, longitude: 2.431 },
    },
  },
];
