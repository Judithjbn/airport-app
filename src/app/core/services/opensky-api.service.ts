// ============================================================
// CORE / SERVICES / opensky-api.service.ts
// ============================================================
// RESPONSABILIDAD ÚNICA: Este servicio SOLO habla con la API.
// No filtra, no transforma, no gestiona estado → eso lo hace la Feature.
//
// MALO (antes): mezclar la llamada HTTP con lógica de negocio (filtros,
//   mapeos) dentro del mismo servicio o incluso del componente.
// BUENO (ahora): servicio "puro" de infraestructura. El componente/facade
//   llama a este servicio y luego aplica su propia lógica.
//
// BUENA PRÁCTICA - inject():
//   MALO:  constructor(private http: HttpClient) {}
//   BUENO: private http = inject(HttpClient);
//   → Más moderno, funciona fuera de constructores (guards, factories).
// ============================================================

import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OpenSkyResponse } from '../models/flight.model';
import { Airspace } from '../models/airport.model';

@Injectable({
  // providedIn: 'root' → singleton a nivel de aplicación (Core).
  // MALO (antes): providerlo en un módulo feature → instancias múltiples.
  providedIn: 'root',
})
export class OpenSkyApiService {
  // BUENA PRÁCTICA: inject() en lugar de inyección por constructor.
  private readonly http = inject(HttpClient);

  // URL base separada: fácil de cambiar para entornos (dev/prod).
  private readonly BASE_URL = 'https://opensky-network.org/api';

  /**
   * Obtiene los estados de todos los vuelos dentro del bounding box
   * del espacio aéreo de un aeropuerto.
   *
   * BUENA PRÁCTICA: Recibe `Airspace` (tipo propio) en lugar de
   * 4 números sueltos → la firma del método es auto-documentada.
   *
   * @param airspace - Bounding box del espacio aéreo del aeropuerto
   * @returns Observable con la respuesta cruda de OpenSky
   */
  getFlightsByAirspace(airspace: Airspace): Observable<OpenSkyResponse> {
    // HttpParams es inmutable: cada .set() devuelve un nuevo objeto.
    // MALO (antes): concatenar la URL manualmente con template literals.
    const params = new HttpParams()
      .set('lamin', airspace.lowerLimit.latitude)
      .set('lomin', airspace.lowerLimit.longitude)
      .set('lamax', airspace.upperLimit.latitude)
      .set('lomax', airspace.upperLimit.longitude);

    return this.http.get<OpenSkyResponse>(`${this.BASE_URL}/states/all`, {
      params,
    });
  }
}
