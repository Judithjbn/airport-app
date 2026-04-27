// ============================================================
// CORE / SERVICES / flight-parser.util.ts
// ============================================================
// Función utilitaria PURA (sin side effects, sin inyección de deps)
// para convertir los arrays crudos de OpenSky en objetos FlightState.
//
// La API OpenSky devuelve los estados como array posicional:
// [icao24, callsign, origin_country, time_pos, last_contact, lon, lat,
//  baro_alt, on_ground, velocity, true_track, vertical_rate, sensors,
//  geo_alt, squawk, spi, position_source]
//
// MALO (antes): hacer el mapeo inline en el componente o en el template.
// BUENO (ahora): función pura y centralizada → testeableunitariamente.
// ============================================================

import { FlightState } from '../models/flight.model';

/**
 * Convierte un array posicional de la API OpenSky en un objeto FlightState tipado.
 * Cada índice corresponde a un campo definido en la documentación oficial.
 *
 * @param raw - Array de valores de la API (mezcla de string/number/boolean/null)
 * @returns FlightState tipado o null si el array es inválido
 */
export function parseFlightState(
  raw: (string | number | boolean | null)[]
): FlightState | null {
  // Validación básica: el array debe tener al menos 17 elementos
  if (!raw || raw.length < 17) return null;

  return {
    icao24: (raw[0] as string) ?? '',
    callsign: raw[1] ? (raw[1] as string).trim() : null,
    origin_country: (raw[2] as string) ?? '',
    time_position: raw[3] as number | null,
    last_contact: (raw[4] as number) ?? 0,
    longitude: raw[5] as number | null,
    latitude: raw[6] as number | null,
    baro_altitude: raw[7] as number | null,
    on_ground: (raw[8] as boolean) ?? true,
    velocity: raw[9] as number | null,
    true_track: raw[10] as number | null,
    vertical_rate: raw[11] as number | null,
    sensors: raw[12] as number[] | null,
    geo_altitude: raw[13] as number | null,
    squawk: raw[14] as string | null,
    spi: (raw[15] as boolean) ?? false,
    position_source: (raw[16] as number) ?? 0,
  };
}

/**
 * Parsea todos los estados de la respuesta y filtra los inválidos.
 * Retorna solo aviones EN VUELO (on_ground === false) con posición conocida.
 *
 * BUENA PRÁCTICA: El filtro de negocio ("solo en vuelo") está aquí,
 * NO en el template (ngIf/if sobre on_ground).
 * → El componente dumb recibe ya los datos filtrados y listos.
 */
export function parseAndFilterFlights(
  rawStates: (string | number | boolean | null)[][] | null
): FlightState[] {
  if (!rawStates) return [];

  return rawStates
    .map(parseFlightState)        // Convertir cada array en FlightState
    .filter((f): f is FlightState => f !== null) // Eliminar nulls (type guard)
    .filter((f) => !f.on_ground)  // ← Solo aviones EN VUELO
    .filter((f) => f.longitude !== null && f.latitude !== null); // Con posición
}
