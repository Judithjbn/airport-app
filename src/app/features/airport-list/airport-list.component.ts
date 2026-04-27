// ============================================================
// FEATURES / AIRPORT-LIST / airport-list.component.ts
// ============================================================
// Página de listado de aeropuertos (componente SMART).
// Usa el patrón Facade para gestionar el estado de la lista.
// ============================================================

import {
  Component,
  OnInit,
  inject,
  ChangeDetectionStrategy,
  signal,
  computed,
} from '@angular/core';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AirportDataService } from '../../core/services/airport-data.service';
import { UnitSystemService } from '../../core/services/unit-system.service';
import { Airport } from '../../core/models/airport.model';
import { CoordinateDirective } from '../../shared/directives/coordinate.directive';

@Component({
  selector: 'app-airport-list',
  standalone: true,
  imports: [CoordinateDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="list-page">
      <header class="list-header">
        <div class="list-header__text">
          <h1>Aeropuertos</h1>
          <p>Selecciona un aeropuerto para ver sus vuelos activos</p>
        </div>

        <!-- Toggle de sistema de unidades en el header -->
        <button class="unit-toggle" (click)="toggleUnits()">
          <!-- computed() → se actualiza reactivamente -->
          {{ unitService.isImperial() ? '🇺🇸 Imperial' : '🌍 Métrico' }}
        </button>
      </header>

      <!-- @for con track: OBLIGATORIO para performance en Angular 17+ -->
      <div class="airports-grid">
        @for (airport of airports(); track airport.code) {
          <article class="airport-item" (click)="selectAirport(airport)">
            <div class="airport-item__code">{{ airport.code }}</div>
            <div class="airport-item__info">
              <h3>{{ airport.name }}</h3>
              <div class="airport-item__coords">
                <!-- Directiva appCoordinate para estilos de coordenada -->
                <span appCoordinate="latitude">
                  {{ airport.coordinates.latitude.toFixed(4) }}°
                </span>
                <span appCoordinate="longitude">
                  {{ airport.coordinates.longitude.toFixed(4) }}°
                </span>
              </div>
              <div class="airport-item__airspace">
                Airspace: <strong>{{ airport.airspace.code }}</strong>
              </div>
            </div>
            <span class="airport-item__arrow">→</span>
          </article>
        } @empty {
          <p class="empty">No hay aeropuertos disponibles.</p>
        }
      </div>
    </div>
  `,
  styles: [`
    .list-page { max-width: 900px; margin: 0 auto; padding: 2rem; }
    .list-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
    .list-header h1 { font-size: 2rem; font-weight: 800; color: #e2e8f0; margin: 0 0 0.25rem; }
    .list-header p { color: #64748b; margin: 0; }
    .unit-toggle {
      background: rgba(99,102,241,0.15); border: 1px solid rgba(99,102,241,0.3);
      color: #a5b4fc; padding: 0.5rem 1.2rem; border-radius: 20px; cursor: pointer;
      font-size: 0.9rem; transition: all 0.2s;
      &:hover { background: rgba(99,102,241,0.25); }
    }
    .airports-grid { display: flex; flex-direction: column; gap: 0.75rem; }
    .airport-item {
      display: flex; align-items: center; gap: 1rem;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
      border-radius: 12px; padding: 1.25rem; cursor: pointer; transition: all 0.2s;
      &:hover { background: rgba(99,102,241,0.1); border-color: rgba(99,102,241,0.3); transform: translateX(4px); }
    }
    .airport-item__code {
      width: 60px; height: 60px; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border-radius: 10px; display: flex; align-items: center; justify-content: center;
      font-weight: 800; color: white; font-size: 0.9rem; flex-shrink: 0;
    }
    .airport-item__info { flex: 1; }
    .airport-item__info h3 { color: #e2e8f0; margin: 0 0 0.4rem; font-size: 1rem; }
    .airport-item__coords { display: flex; gap: 0.75rem; margin-bottom: 0.3rem; }
    .airport-item__airspace { font-size: 0.8rem; color: #475569; }
    .airport-item__arrow { color: #4c1d95; font-size: 1.5rem; }
    .empty { color: #475569; text-align: center; padding: 3rem; }
  `],
})
export class AirportListComponent implements OnInit {
  private readonly airportService = inject(AirportDataService);
  private readonly router = inject(Router);
  // UnitSystemService inyectado en el componente SMART
  // El componente Dumb (airport-item podría existir) NO lo inyectaría.
  readonly unitService = inject(UnitSystemService);

  // toSignal() convierte un Observable en un Signal (Angular 16+)
  // MALO (antes): suscribirse manualmente y guardar en array local.
  // BUENO (ahora): toSignal() gestiona suscripción y cleanup automáticamente.
  readonly airports = toSignal(this.airportService.getAirports(), {
    initialValue: [] as Airport[],
  });

  ngOnInit(): void {
    // Si hubiera inicialización asíncrona, iría aquí.
    // Con toSignal() ya está manejado.
  }

  selectAirport(airport: Airport): void {
    // El componente Smart es el responsable de la navegación
    this.router.navigate(['/airports', airport.code]);
  }

  toggleUnits(): void {
    // Delegar la acción al servicio → el componente no sabe la lógica
    this.unitService.toggleUnitSystem();
  }
}
