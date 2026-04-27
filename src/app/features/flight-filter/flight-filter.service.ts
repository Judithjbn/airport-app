// ============================================================
// FEATURES / FLIGHT-FILTER / flight-filter.service.ts
// ============================================================
// Servicio de estado para el formulario de filtros de vuelo.
// Sigue el patrón Facade pero más ligero (sin BehaviorSubject complejo).
//
// RESPONSABILIDADES:
//   1. Gestionar el FormGroup tipado del filtro (definición del formulario)
//   2. Enviar los filtros a la API (Stubby POST /api/flight-filter)
//   3. Aplicar los filtros localmente sobre una lista de vuelos
//   4. Exponer los resultados filtrados como Observable
// ============================================================

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  FormGroup,
  FormControl,
  Validators,
  NonNullableFormBuilder,
} from '@angular/forms';
import { BehaviorSubject, Observable, debounceTime, distinctUntilChanged, map, switchMap, of, catchError } from 'rxjs';
import { FlightState } from '../../core/models/flight.model';
import {
  noNegativeSpeedValidator,
  maxSpeedValidator,
  icaoCallsignValidator,
  speedRangeValidator,
  altitudeRangeValidator,
} from '../../core/validators/flight-filter.validators';

// ── Tipado fuerte del FormGroup ──────────────────────────────────
// BUENA PRÁCTICA: Typed Forms (Angular 14+) → TypeScript conoce el
// tipo de cada control. Sin esto, form.get('campo') devuelve AbstractControl.
export interface FlightFilterFormValue {
  callsign: string;
  country: string;
  minSpeed: number | '';
  maxSpeed: number | '';
  minAltitude: number | '';
  maxAltitude: number | '';
}

// Tipo del FormGroup con controles tipados explícitamente
export type FlightFilterForm = FormGroup<{
  callsign:    FormControl<string>;
  country:     FormControl<string>;
  minSpeed:    FormControl<number | ''>;
  maxSpeed:    FormControl<number | ''>;
  minAltitude: FormControl<number | ''>;
  maxAltitude: FormControl<number | ''>;
}>;

const API_BASE = 'http://localhost:8882/api';

@Injectable()
export class FlightFilterService {
  private readonly http = inject(HttpClient);
  // NonNullableFormBuilder → los controles son NonNullable por defecto
  // MALO: new FormBuilder() → los controles pueden ser null.
  // BUENO: NonNullableFormBuilder → tipado más estricto y seguro.
  private readonly fb = inject(NonNullableFormBuilder);

  // ── Definición del FormGroup tipado ────────────────────────────
  // BUENA PRÁCTICA: definir el formulario en el SERVICIO, no en el componente.
  // El componente solo lo usa → separación de lógica y presentación.
  readonly form: FlightFilterForm = this.fb.group(
    {
      // FormControl<string> con validators síncronos
      callsign: this.fb.control('', [
        icaoCallsignValidator, // Custom: formato ICAO
      ]),

      country: this.fb.control('', [
        Validators.minLength(2), // Mínimo 2 caracteres
        Validators.maxLength(50),
      ]),

      // Controles de rango: validados individualmente + cruzados
      minSpeed: this.fb.control<number | ''>('' as number | '', [
        noNegativeSpeedValidator,     // Custom: no negativo
        maxSpeedValidator(1200),      // Custom factory: máximo 1200 kt
      ]),

      maxSpeed: this.fb.control<number | ''>('' as number | '', [
        noNegativeSpeedValidator,
        maxSpeedValidator(1200),
      ]),

      minAltitude: this.fb.control<number | ''>('' as number | '', [
        noNegativeSpeedValidator,  // Reutilizamos: altitud tampoco puede ser negativa
      ]),

      maxAltitude: this.fb.control<number | ''>('' as number | '', [
        noNegativeSpeedValidator,
      ]),
    },
    {
      // VALIDADORES CRUZADOS (cross-field): se aplican al FormGroup.
      // Se ejecutan después de los validadores individuales de cada control.
      validators: [
        speedRangeValidator,    // minSpeed < maxSpeed
        altitudeRangeValidator, // minAltitude < maxAltitude
      ],
    }
  );

  // ── Resultado de los filtros aplicados ─────────────────────────
  private readonly _filteredFlights$ = new BehaviorSubject<FlightState[]>([]);
  readonly filteredFlights$ = this._filteredFlights$.asObservable();

  /**
   * Aplica los filtros a una lista de vuelos localmente.
   * En un proyecto real, esta lógica podría ir al servidor.
   *
   * OPERADORES RxJS:
   *   - debounceTime(300): espera 300ms tras el último cambio (evita filtrar en cada tecla)
   *   - distinctUntilChanged(): no recalcula si el valor no cambió
   *   - map(): transforma el valor del formulario en vuelos filtrados
   */
  filterFlights(flights: FlightState[]): Observable<FlightState[]> {
    return this.form.valueChanges.pipe(
      debounceTime(300), // Esperar 300ms tras el último keystroke
      distinctUntilChanged(
        // Comparar por valor serializado para detectar cambios reales
        (a, b) => JSON.stringify(a) === JSON.stringify(b)
      ),
      map((filters) => this._applyFilters(flights, filters))
    );
  }

  /**
   * Envía los filtros a la API Stubby para que el servidor filtre.
   * Usa switchMap: si el formulario cambia antes de que responda la API,
   * cancela la petición anterior y lanza una nueva.
   */
  submitFiltersToApi(): Observable<unknown> {
    if (this.form.invalid) {
      return of(null); // No enviar si el formulario tiene errores
    }

    return of(this.form.value).pipe(
      switchMap((filters) =>
        this.http.post(`${API_BASE}/flight-filter`, filters).pipe(
          catchError((err) => {
            console.error('Error enviando filtros a la API:', err);
            return of(null);
          })
        )
      )
    );
  }

  /** Resetea el formulario a sus valores iniciales */
  resetFilters(): void {
    this.form.reset();
    this._filteredFlights$.next([]);
  }

  // ── Lógica de filtrado local ────────────────────────────────────
  private _applyFilters(
    flights: FlightState[],
    filters: Partial<FlightFilterFormValue>
  ): FlightState[] {
    return flights.filter((flight) => {
      // Filtro callsign: incluye si el callsign contiene el texto buscado
      if (filters.callsign && flight.callsign) {
        if (!flight.callsign.toLowerCase().includes(filters.callsign.toLowerCase())) {
          return false;
        }
      }

      // Filtro país de origen
      if (filters.country) {
        if (!flight.origin_country.toLowerCase().includes(filters.country.toLowerCase())) {
          return false;
        }
      }

      // Filtro velocidad mínima
      if (filters.minSpeed !== '' && filters.minSpeed !== undefined && flight.velocity !== null) {
        if (flight.velocity < Number(filters.minSpeed)) return false;
      }

      // Filtro velocidad máxima
      if (filters.maxSpeed !== '' && filters.maxSpeed !== undefined && flight.velocity !== null) {
        if (flight.velocity > Number(filters.maxSpeed)) return false;
      }

      // Filtro altitud mínima
      if (filters.minAltitude !== '' && filters.minAltitude !== undefined && flight.geo_altitude !== null) {
        if (flight.geo_altitude < Number(filters.minAltitude)) return false;
      }

      // Filtro altitud máxima
      if (filters.maxAltitude !== '' && filters.maxAltitude !== undefined && flight.geo_altitude !== null) {
        if (flight.geo_altitude > Number(filters.maxAltitude)) return false;
      }

      return true;
    });
  }
}
