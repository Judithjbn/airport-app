// ============================================================
// FEATURES / AIRPORT-DETAIL / SERVICES / airport-detail.facade.ts
// ============================================================
// FACADE / CONTROLLER PATTERN para la feature de detalle de aeropuerto.
//
// RESPONSABILIDADES:
//   1. Gestionar el estado de la feature (aeropuerto + vuelos + loading + error)
//   2. Orquestar llamadas a servicios de Core (AirportDataService + OpenSkyApiService)
//   3. Aplicar lógica de negocio (parsear, filtrar, cachear)
//   4. Exponer datos como observables de solo lectura al componente Smart
//
// MALO (antes): toda esta lógica en el componente → componente enorme,
//   imposible de testear, mezcla de UI y lógica de negocio.
// BUENO (ahora): el componente Smart llama métodos del facade y se suscribe
//   a sus observables → separación limpia de responsabilidades.
//
// PATRÓN BehaviorSubject PRIVADO:
//   MALO: state$ = new BehaviorSubject(initial) → cualquiera puede hacer .next()
//   BUENO: private _state$ = new BehaviorSubject(initial)
//          readonly state$ = this._state$.asObservable()
// ============================================================

import { Injectable, inject, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subject, switchMap, tap, catchError, of, takeUntil, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';

import { AirportDataService } from '../../../core/services/airport-data.service';
import { OpenSkyApiService } from '../../../core/services/opensky-api.service';
import { parseAndFilterFlights } from '../../../core/services/flight-parser.util';
import { Airport } from '../../../core/models/airport.model';
import { FlightState } from '../../../core/models/flight.model';
import { ApiState, initialApiState } from '../../../core/models/api-response.model';

// El estado completo de la feature
interface AirportDetailState {
  readonly airport: ApiState<Airport>;
  readonly flights: ApiState<FlightState[]>;
}

@Injectable()  // Sin providedIn: 'root' → se provee SOLO en la feature (scope reducido)
export class AirportDetailFacade implements OnDestroy {
  // inject() moderno en lugar de constructor
  private readonly airportService = inject(AirportDataService);
  private readonly openSkyService = inject(OpenSkyApiService);

  // ============================================================
  // ESTADO PRIVADO: BehaviorSubject con estado inicial
  // BehaviorSubject porque queremos el último valor al suscribirse.
  // MALO: Subject() → no emite el valor actual a nuevos suscriptores.
  // BUENO: BehaviorSubject() → los componentes reciben el estado actual.
  // ============================================================
  private readonly _state$ = new BehaviorSubject<AirportDetailState>({
    airport: initialApiState<Airport>(),
    flights: initialApiState<FlightState[]>(),
  });

  // Subject para gestionar la destrucción (evitar memory leaks)
  // takeUntilDestroyed() es la alternativa moderna en standalone components,
  // pero en servicios seguimos usando takeUntil + Subject.
  private readonly _destroy$ = new Subject<void>();

  // ============================================================
  // OBSERVABLES PÚBLICOS DE SOLO LECTURA
  // El componente Smart solo puede LEER, no puede hacer .next()
  // ============================================================

  /** Estado completo del aeropuerto seleccionado */
  readonly airport$ = this._state$.pipe(map((s) => s.airport));

  /** Solo los datos del aeropuerto (sin loading/error) */
  readonly airportData$ = this.airport$.pipe(map((s) => s.data));

  /** Estado de los vuelos */
  readonly flights$ = this._state$.pipe(map((s) => s.flights));

  /** Solo la lista de vuelos */
  readonly flightsList$ = this.flights$.pipe(map((s) => s.data ?? []));

  /** Contador de vuelos en tiempo real */
  readonly flightsCount$ = this.flightsList$.pipe(map((f) => f.length));

  /** ¿Está cargando algo? (aeropuerto O vuelos) */
  readonly isLoading$ = this._state$.pipe(
    map((s) => s.airport.loading || s.flights.loading)
  );

  /** Error combinado: el primero que exista */
  readonly error$ = this._state$.pipe(
    map((s) => s.airport.error ?? s.flights.error)
  );

  // ============================================================
  // MÉTODOS DE ACCIÓN (los únicos que pueden mutar el estado)
  // ============================================================

  /**
   * Carga el aeropuerto y sus vuelos activos.
   * Usa switchMap: si se llama de nuevo antes de que termine,
   * CANCELA la llamada anterior (evita race conditions).
   *
   * MALO (antes): dos llamadas separadas sin coordinación → race conditions.
   * BUENO (ahora): switchMap encadena ambas llamadas en secuencia.
   */
  loadAirportDetail(code: string): void {
    // Activar loading para el aeropuerto
    this._updateState({ airport: { data: null, loading: true, error: null } });

    this.airportService
      .getAirportByCode(code)
      .pipe(
        tap((airport) => {
          if (!airport) {
            // Aeropuerto no encontrado → error sin datos
            this._updateState({
              airport: { data: null, loading: false, error: `Aeropuerto '${code}' no encontrado` },
            });
            return;
          }
          // Aeropuerto encontrado → actualizar estado y cargar vuelos
          this._updateState({
            airport: { data: airport, loading: false, error: null },
            flights: { data: null, loading: true, error: null },
          });
        }),

        // switchMap: si el observable de arriba emite, cambia al de vuelos.
        // Cancela automáticamente si se llama loadAirportDetail() de nuevo.
        switchMap((airport) => {
          if (!airport) return of(null); // Sin aeropuerto, no llamar a OpenSky

          return this.openSkyService.getFlightsByAirspace(airport.airspace).pipe(
            tap((response) => {
              // Parsear + filtrar (solo en vuelo, con posición) en el facade
              const flights = parseAndFilterFlights(response.states);
              this._updateState({
                flights: { data: flights, loading: false, error: null },
              });
            }),
            catchError((err: Error) => {
              // Error en OpenSky → actualizar solo la parte de vuelos
              this._updateState({
                flights: { data: null, loading: false, error: err.message },
              });
              return of(null); // Continuar el stream sin romperlo
            })
          );
        }),

        // CLAVE: takeUntil para cancelar la suscripción cuando el facade se destruye.
        // Sin esto → memory leak si el usuario navega antes de que termine la llamada.
        takeUntil(this._destroy$)
      )
      .subscribe();
  }

  /**
   * Actualiza el estado de forma INMUTABLE usando spread operator.
   * MALO (antes): mutar directamente el objeto de estado → cambios no detectados.
   * BUENO (ahora): crear un nuevo objeto → Angular detecta el cambio.
   */
  private _updateState(partial: Partial<AirportDetailState>): void {
    this._state$.next({
      ...this._state$.getValue(), // Estado actual
      ...partial,                  // Sobrescribir solo las partes que cambian
    });
  }

  /** Limpieza al destruir el facade (buenas prácticas de memoria) */
  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }
}
