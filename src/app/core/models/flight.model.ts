// ============================================================
// CORE / MODELS / flight.model.ts
// ============================================================
// La API OpenSky devuelve los estados de vuelo como un ARRAY
// de valores posicionados (índice 0 = icao24, índice 1 = callsign…).
// MALO (antes): usar `any[]` y acceder por índice directamente en
//   los componentes → código frágil y sin tipado.
// BUENO (ahora): definir una interfaz clara y parsear en el servicio,
//   de forma que el resto de la app trabaja con objetos tipados.
// ============================================================

/**
 * Estado de un avión en vuelo según la API OpenSky Network.
 * Todas las propiedades son readonly (no mutamos datos de vuelo en cliente).
 */
export interface FlightState {
  readonly icao24: string;          // Identificador único ICAO
  readonly callsign: string | null; // Indicativo de vuelo (puede ser null)
  readonly origin_country: string;  // País de origen de la aeronave
  readonly time_position: number | null; // Timestamp última posición
  readonly last_contact: number;    // Timestamp último contacto
  readonly longitude: number | null;
  readonly latitude: number | null;
  readonly baro_altitude: number | null; // Altitud barométrica (metros)
  readonly on_ground: boolean;      // ← CLAVE: filtramos los que sean false
  readonly velocity: number | null; // Velocidad en m/s
  readonly true_track: number | null; // Rumbo en grados
  readonly vertical_rate: number | null; // Tasa vertical (m/s)
  readonly sensors: number[] | null;
  readonly geo_altitude: number | null; // Altitud geométrica (metros)
  readonly squawk: string | null;
  readonly spi: boolean;
  readonly position_source: number;
}

/**
 * Respuesta completa de la API OpenSky /states/all
 * BUENA PRÁCTICA: Interfaz genérica para envoltorios de API →
 *   permite reutilizar el patrón con ApiResponse<T> en otros servicios.
 */
export interface OpenSkyResponse {
  readonly time: number;
  readonly states: (string | number | boolean | null)[][] | null;
}

// ============================================================
// UTILITY TYPES para FlightState
// ============================================================

/**
 * Sólo los campos que mostramos en la tarjeta de lista (Fase 1).
 * MALO (antes): pasar el objeto completo al componente dumb y
 *   dejar que él decida qué usar → acoplamiento innecesario.
 * BUENO (ahora): Pick define exactamente el contrato del componente.
 */
export type FlightCardData = Pick<
  FlightState,
  | 'icao24'
  | 'callsign'
  | 'origin_country'
  | 'longitude'
  | 'latitude'
  | 'velocity'
  | 'vertical_rate'
  | 'geo_altitude'
>;

/**
 * Sólo posición: útil para el canvas (Fase 2).
 */
export type FlightPosition = Pick<
  FlightState,
  'icao24' | 'callsign' | 'longitude' | 'latitude' | 'true_track'
>;
