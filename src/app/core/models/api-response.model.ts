// ============================================================
// CORE / MODELS / api-response.model.ts
// ============================================================
// BUENA PRÁCTICA: Interfaz GENÉRICA para envolver cualquier
// respuesta de API con metadatos de estado (loading, error).
// MALO (antes): cada servicio manejaba loading/error de forma distinta
//   con variables booleanas sueltas → código inconsistente y duplicado.
// BUENO (ahora): un solo tipo genérico reutilizable en toda la app.
// ============================================================

/**
 * Envoltorio genérico para el estado de cualquier llamada asíncrona.
 * T = tipo de datos que esperamos recibir.
 *
 * Ejemplo de uso:
 *   ApiState<FlightState[]>  → estado de la lista de vuelos
 *   ApiState<Airport>        → estado del detalle de aeropuerto
 */
export interface ApiState<T> {
  readonly data: T | null;
  readonly loading: boolean;
  readonly error: string | null;
}

/**
 * Estado inicial reutilizable: sin datos, sin carga, sin error.
 * Función factory genérica para inicializar cualquier ApiState<T>.
 *
 * MALO (antes): { data: null, loading: false, error: null } repetido en
 *   cada servicio → propenso a olvidar alguna propiedad.
 * BUENO (ahora): initialApiState<T>() garantiza consistencia.
 */
export function initialApiState<T>(): ApiState<T> {
  return {
    data: null,
    loading: false,
    error: null,
  };
}
