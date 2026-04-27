// ============================================================
// FEATURES / AIRPORT-DETAIL / airport-detail.component.ts (REFACTORIZADO)
// ============================================================
// CAMBIOS RESPECTO A LA VERSION ANTERIOR:
//
//   ✅ AÑADIDO: Lee el Airport del RESOLVER (route.data['airport'])
//      en lugar de cargarlo desde el facade.
//      → El componente se activa YA CON los datos (sin spinner inicial).
//   ✅ AÑADIDO: FlightFilterFormComponent integrado
//   ✅ AÑADIDO: Operadores RxJS adicionales: combineLatest, startWith
//   ✅ MANTENIDO: Facade para los vuelos (aún necesita carga async)
// ============================================================

import {
  Component,
  OnInit,
  inject,
  ChangeDetectionStrategy,
  Input,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { combineLatest, map, startWith } from 'rxjs';

import { AirportDetailFacade } from './services/airport-detail.facade';
import { AirportInfoCardComponent } from './components/airport-info-card.component';
import { FlightCanvasComponent } from './components/flight-canvas.component';
import { FlightCardComponent } from '../../shared/components/flight-card.component';
import { FlightFilterFormComponent } from '../flight-filter/flight-filter-form.component';
import { FlightFilterService } from '../flight-filter/flight-filter.service';
import { FlightCardData, FlightPosition } from '../../core/models/flight.model';
import { Airport } from '../../core/models/airport.model';

@Component({
  selector: 'app-airport-detail',
  standalone: true,
  imports: [
    AsyncPipe,
    AirportInfoCardComponent,
    FlightCanvasComponent,
    FlightCardComponent,
    FlightFilterFormComponent, // NUEVO: formulario de filtros
  ],
  providers: [
    AirportDetailFacade,
    FlightFilterService, // El servicio del formulario comparte scope con este componente
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="detail-page">
      <button class="back-btn" (click)="goBack()">← Volver</button>

      @if (facade.isLoading$ | async) {
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Cargando vuelos activos...</p>
        </div>
      }

      @if (facade.error$ | async; as error) {
        <div class="error-state">
          <span>⚠️</span>
          <p>{{ error }}</p>
          <button (click)="retryLoad()">Reintentar</button>
        </div>
      }

      <!-- El aeropuerto viene del RESOLVER → ya disponible sin spinner -->
      @if (resolvedAirport) {
        <app-airport-info-card [airport]="resolvedAirport" />

        <div class="view-toggle">
          <button [class.active]="viewMode === 'list'" (click)="viewMode = 'list'">📋 Lista</button>
          <button [class.active]="viewMode === 'canvas'" (click)="viewMode = 'canvas'">🗺️ Radar</button>
        </div>

        <div class="flights-header">
          <h3>Vuelos activos</h3>
          <span class="flights-count">{{ facade.flightsCount$ | async }} aviones en vuelo</span>
        </div>

        @switch (viewMode) {
          @case ('list') {
            <!-- Formulario de filtros reactivo -->
            <app-flight-filter-form
              (filtersApplied)="onFiltersApplied()"
            />

            <!-- combineLatest: mezcla vuelos + filtros reactivamente -->
            <div class="flights-grid">
              @for (flight of (filteredFlightCards$ | async) ?? []; track flight.icao24) {
                <app-flight-card
                  [flight]="flight"
                  (cardClicked)="onFlightClicked($event)"
                />
              } @empty {
                <div class="empty-state">
                  <p>No hay vuelos que coincidan con los filtros.</p>
                </div>
              }
            </div>
          }
          @case ('canvas') {
            <app-flight-canvas
              [airport]="resolvedAirport"
              [flights]="(flightPositions$ | async) ?? []"
            />
          }
        }
      }
    </div>
  `,
  styles: [`
    .detail-page { max-width: 1200px; margin: 0 auto; padding: 2rem; }
    .back-btn { background: none; border: 1px solid rgba(255,255,255,0.1); color: #94a3b8; padding: 0.5rem 1rem; border-radius: 8px; cursor: pointer; margin-bottom: 2rem; &:hover { color: #e2e8f0; } }
    .loading-state { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 4rem; color: #94a3b8; }
    .spinner { width: 40px; height: 40px; border: 3px solid rgba(99,102,241,0.2); border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .error-state { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); border-radius: 12px; padding: 1.5rem; display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem; }
    .error-state p { color: #fca5a5; flex: 1; }
    .error-state button { background: rgba(239,68,68,0.2); border: 1px solid rgba(239,68,68,0.4); color: #fca5a5; padding: 0.4rem 1rem; border-radius: 6px; cursor: pointer; }
    .view-toggle { display: flex; gap: 0.5rem; margin-bottom: 1.5rem; }
    .view-toggle button { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #94a3b8; padding: 0.5rem 1rem; border-radius: 8px; cursor: pointer; }
    .view-toggle button.active { background: rgba(99,102,241,0.2); border-color: rgba(99,102,241,0.4); color: #a5b4fc; }
    .flights-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
    .flights-header h3 { color: #e2e8f0; font-size: 1rem; font-weight: 600; }
    .flights-count { font-size: 0.85rem; color: #60a5fa; background: rgba(96,165,250,0.1); padding: 3px 10px; border-radius: 20px; }
    .flights-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; }
    .empty-state { grid-column: 1/-1; text-align: center; padding: 3rem; color: #475569; }
  `],
})
export class AirportDetailComponent implements OnInit {
  readonly facade = inject(AirportDetailFacade);
  readonly filterService = inject(FlightFilterService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  viewMode: 'list' | 'canvas' = 'list';

  // NUEVO: el aeropuerto viene del RESOLVER (precargado antes de activar la ruta).
  // withComponentInputBinding() en app.config permite leer route.data como @Input.
  // Aquí lo leemos manualmente de route.snapshot.data para mayor claridad.
  resolvedAirport: Airport | null = null;

  private airportCode!: string;

  // combineLatest: emite cuando CUALQUIERA de los dos observables cambia.
  // Ideal para combinar vuelos + cambios del formulario de filtros.
  // startWith([]) → emite inmediatamente con array vacío (evita null en el template).
  readonly filteredFlightCards$ = combineLatest([
    this.facade.flightsList$,
    this.filterService.form.valueChanges.pipe(startWith(this.filterService.form.value)),
  ]).pipe(
    map(([flights, _filterValues]) => {
      // Aplicar filtros del formulario a los vuelos
      const filtered = this._applyCurrentFilters(flights);
      // Transformar a FlightCardData (Pick<FlightState,...>)
      return filtered.map((f): FlightCardData => ({
        icao24: f.icao24,
        callsign: f.callsign,
        origin_country: f.origin_country,
        longitude: f.longitude,
        latitude: f.latitude,
        velocity: f.velocity,
        vertical_rate: f.vertical_rate,
        geo_altitude: f.geo_altitude,
      }));
    })
  );

  readonly flightPositions$ = this.facade.flightsList$.pipe(
    map((flights) =>
      flights.map((f): FlightPosition => ({
        icao24: f.icao24,
        callsign: f.callsign,
        longitude: f.longitude,
        latitude: f.latitude,
        true_track: f.true_track,
      }))
    )
  );

  ngOnInit(): void {
    this.airportCode = this.route.snapshot.paramMap.get('code') ?? '';

    // Leer el aeropuerto del resolver: ya está disponible en route.snapshot.data
    // ANTES: el componente hacía la llamada HTTP → spinner visible al entrar.
    // AHORA: el resolver ya hizo la llamada → dato disponible inmediatamente.
    this.resolvedAirport = this.route.snapshot.data['airport'] ?? null;

    if (!this.airportCode) {
      this.router.navigate(['/airports']);
      return;
    }

    // Solo necesitamos cargar los VUELOS (el aeropuerto ya lo tenemos del resolver)
    this.facade.loadAirportDetail(this.airportCode);
  }

  goBack(): void {
    this.router.navigate(['/airports']);
  }

  retryLoad(): void {
    this.facade.loadAirportDetail(this.airportCode);
  }

  onFlightClicked(icao24: string): void {
    console.log('Vuelo seleccionado:', icao24);
  }

  onFiltersApplied(): void {
    console.log('Filtros enviados a la API Stubby');
  }

  // Aplica los filtros del formulario a la lista de vuelos
  private _applyCurrentFilters(flights: any[]): any[] {
    const filters = this.filterService.form.value;
    return flights.filter((f) => {
      if (filters.callsign && f.callsign && !f.callsign.toLowerCase().includes(filters.callsign.toLowerCase())) return false;
      if (filters.country && !f.origin_country.toLowerCase().includes(filters.country.toLowerCase())) return false;
      if (filters.minSpeed !== '' && f.velocity !== null && f.velocity < Number(filters.minSpeed)) return false;
      if (filters.maxSpeed !== '' && f.velocity !== null && f.velocity > Number(filters.maxSpeed)) return false;
      if (filters.minAltitude !== '' && f.geo_altitude !== null && f.geo_altitude < Number(filters.minAltitude)) return false;
      if (filters.maxAltitude !== '' && f.geo_altitude !== null && f.geo_altitude > Number(filters.maxAltitude)) return false;
      return true;
    });
  }
}
