// ============================================================
// CORE / MODELS / airport.model.ts
// ============================================================
// BUENA PRÁCTICA: Interfaces con propiedades `readonly` para
// datos que vienen de la API y NO deben mutar en el cliente.
// MALO (antes): interface Airport { name: string; code: string; }
//   → Sin readonly, cualquier parte del código podría mutar el objeto.
// BUENO (ahora): todas las props son readonly → inmutabilidad garantizada.
// ============================================================

/**
 * Coordenadas geográficas reutilizables (lat/lon).
 * Readonly: los datos de posición no deben cambiar una vez creados.
 */
export interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * Límites del espacio aéreo controlado (airspace bounding box).
 * Usamos sub-interfaces para mantener la cohesión y la reutilización.
 */
export interface Airspace {
  readonly code: string;
  readonly lowerLimit: Coordinates; // Esquina SW del bounding box
  readonly upperLimit: Coordinates; // Esquina NE del bounding box
}

/**
 * Modelo principal de Aeropuerto.
 * BUENA PRÁCTICA: Separar el modelo de dominio (Airport) del DTO
 * que llega de la API → así el contrato interno no depende del externo.
 */
export interface Airport {
  readonly name: string;
  readonly code: string; // Código IATA (BCN, MAD…)
  readonly coordinates: Coordinates;
  readonly airspace: Airspace;
}

// ============================================================
// UTILITY TYPES (TypeScript avanzado)
// ============================================================
// MALO (antes): crear interfaces duplicadas para cada uso.
// BUENO (ahora): Pick/Omit/Partial para derivar DTOs sin repetición.

/** Sólo nombre y código: útil para listas compactas o selects */
export type AirportSummary = Pick<Airport, 'name' | 'code'>;

/** Sólo coordenadas: útil para el canvas o mapas */
export type AirportLocation = Pick<Airport, 'code' | 'coordinates' | 'airspace'>;
