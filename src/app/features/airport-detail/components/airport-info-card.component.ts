// ============================================================
// FEATURES / AIRPORT-DETAIL / COMPONENTS / airport-info-card.component.ts
// ============================================================
// Componente DUMB que muestra la información estática de un aeropuerto.
// Recibe el aeropuerto por @Input, no sabe nada de cómo se obtuvo.
// ============================================================

import {
  Component,
  Input,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Airport } from '../../../core/models/airport.model';
import { CoordinateDirective } from '../../../shared/directives/coordinate.directive';

@Component({
  selector: 'app-airport-info-card',
  standalone: true,
  imports: [CoordinateDirective], // Solo imports de Shared, nunca de otras Features
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="airport-card">
      <div class="airport-card__badge">
        <span class="airport-card__code">{{ airport.code }}</span>
      </div>

      <div class="airport-card__info">
        <h2 class="airport-card__name">{{ airport.name }}</h2>

        <div class="airport-card__coords">
          <div class="coord-row">
            <span class="coord-label">Latitud</span>
            <!-- Directiva appCoordinate para estilos consistentes -->
            <span appCoordinate="latitude">
              {{ airport.coordinates.latitude.toFixed(4) }}° N
            </span>
          </div>
          <div class="coord-row">
            <span class="coord-label">Longitud</span>
            <span appCoordinate="longitude">
              {{ airport.coordinates.longitude.toFixed(4) }}° E
            </span>
          </div>
        </div>

        <div class="airport-card__airspace">
          <span class="airspace-label">Espacio aéreo</span>
          <span class="airspace-code">{{ airport.airspace.code }}</span>
          <div class="airspace-bounds">
            <small>
              SW: <span appCoordinate="latitude">{{ airport.airspace.lowerLimit.latitude.toFixed(4) }}</span>
              / <span appCoordinate="longitude">{{ airport.airspace.lowerLimit.longitude.toFixed(4) }}</span>
            </small>
            <small>
              NE: <span appCoordinate="latitude">{{ airport.airspace.upperLimit.latitude.toFixed(4) }}</span>
              / <span appCoordinate="longitude">{{ airport.airspace.upperLimit.longitude.toFixed(4) }}</span>
            </small>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .airport-card {
      display: flex;
      gap: 1.5rem;
      background: linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.08));
      border: 1px solid rgba(99,102,241,0.3);
      border-radius: 16px;
      padding: 1.5rem;
      margin-bottom: 2rem;
    }
    .airport-card__badge {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 80px;
      height: 80px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border-radius: 12px;
      flex-shrink: 0;
    }
    .airport-card__code {
      font-size: 1.5rem;
      font-weight: 800;
      color: white;
      letter-spacing: 0.05em;
    }
    .airport-card__info { flex: 1; }
    .airport-card__name { font-size: 1.1rem; font-weight: 600; color: #e2e8f0; margin: 0 0 1rem; }
    .airport-card__coords { display: flex; gap: 1.5rem; margin-bottom: 1rem; }
    .coord-row { display: flex; flex-direction: column; gap: 4px; }
    .coord-label { font-size: 0.7rem; text-transform: uppercase; color: #64748b; letter-spacing: 0.1em; }
    .airport-card__airspace { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
    .airspace-label { font-size: 0.75rem; color: #64748b; }
    .airspace-code { background: rgba(99,102,241,0.2); color: #a5b4fc; padding: 2px 8px; border-radius: 4px; font-size: 0.85rem; font-weight: 600; }
    .airspace-bounds { display: flex; gap: 1rem; width: 100%; }
    small { color: #475569; font-size: 0.75rem; }
  `],
})
export class AirportInfoCardComponent {
  // required: true → TypeScript y Angular garantizan que se pase el Input
  // MALO (antes): @Input() airport: Airport (puede ser undefined, propenso a errores)
  // BUENO (ahora): @Input({ required: true }) airport!: Airport
  @Input({ required: true }) airport!: Airport;
}
