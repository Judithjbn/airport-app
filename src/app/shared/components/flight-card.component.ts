// ============================================================
// SHARED / COMPONENTS / flight-card / flight-card.component.ts
// ============================================================
// Componente DUMB (tonto) para mostrar la información de un vuelo.
//
// REGLAS DEL COMPONENTE DUMB:
//   ✅ Recibe datos únicamente por @Input()
//   ✅ Notifica acciones únicamente por @Output()
//   ✅ NO inyecta servicios de negocio (no sabe de facades, no hace HTTP)
//   ✅ standalone: true
//   ✅ changeDetection: ChangeDetectionStrategy.OnPush (performance)
//
// MALO (antes): el componente de tarjeta tenía inyectado un servicio
//   para hacer algo al hacer click → acoplamiento, difícil de reutilizar.
// BUENO (ahora): emite un evento y el componente SMART decide qué hacer.
// ============================================================

import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FlightCardData } from '../../core/models/flight.model';
import { UnitConvertPipe } from '../pipes/unit-convert.pipe';
import { CoordinateDirective } from '../directives/coordinate.directive';

@Component({
  selector: 'app-flight-card',
  standalone: true, // BUENA PRÁCTICA: standalone siempre en Shared
  // Imports locales: solo pipes y directivas standalone necesarias
  imports: [UnitConvertPipe, CoordinateDirective],
  changeDetection: ChangeDetectionStrategy.OnPush, // Solo detecta cambios si el @Input cambia por referencia
  template: `
    <!-- flight-card.component.html (inline por brevedad) -->
    <!-- BUENA PRÁCTICA: Control Flow nativo @if/@for en lugar de *ngIf/*ngFor -->

    <article class="flight-card" (click)="onCardClick()">
      <!-- Cabecera: ICAO + Callsign -->
      <header class="flight-card__header">
        <span class="flight-card__icao">{{ flight.icao24.toUpperCase() }}</span>
        <!-- @if nativo Angular 17+ (NO *ngIf) -->
        @if (flight.callsign) {
          <span class="flight-card__callsign">{{ flight.callsign }}</span>
        } @else {
          <span class="flight-card__callsign flight-card__callsign--unknown">N/A</span>
        }
      </header>

      <!-- País de origen -->
      <div class="flight-card__country">
        <span class="label">País:</span>
        <strong>{{ flight.origin_country }}</strong>
      </div>

      <!-- Posición con directiva appCoordinate para estilado especial -->
      <div class="flight-card__position">
        <span class="label">Lat:</span>
        <!-- appCoordinate='latitude' → aplica estilo azul monospace -->
        <span appCoordinate="latitude">{{ flight.latitude?.toFixed(4) }}°</span>

        <span class="label">Lon:</span>
        <!-- appCoordinate='longitude' → aplica estilo verde monospace -->
        <span appCoordinate="longitude">{{ flight.longitude?.toFixed(4) }}°</span>
      </div>

      <!-- Datos de vuelo con pipe de conversión de unidades -->
      <div class="flight-card__data">
        <div class="data-item">
          <span class="label">Velocidad</span>
          <!-- unitConvert pipe: convierte m/s a kt si sistema imperial -->
          <span class="value">{{ flight.velocity | unitConvert: 'speed' }}</span>
        </div>

        <div class="data-item">
          <span class="label">Altitud</span>
          <!-- unitConvert pipe: convierte metros a pies si sistema imperial -->
          <span class="value">{{ flight.geo_altitude | unitConvert: 'altitude' }}</span>
        </div>

        <div class="data-item">
          <span class="label">Tasa Vert.</span>
          <!-- unitConvert pipe: convierte m/s a ft/min si sistema imperial -->
          <span class="value">{{ flight.vertical_rate | unitConvert: 'verticalRate' }}</span>
        </div>
      </div>
    </article>
  `,
  styles: [`
    .flight-card {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 1rem;
      cursor: pointer;
      transition: all 0.2s ease;
      &:hover { background: rgba(255,255,255,0.08); transform: translateY(-2px); }
    }
    .flight-card__header { display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.75rem; }
    .flight-card__icao { font-weight: 700; font-size: 1rem; color: #e2e8f0; }
    .flight-card__callsign { font-size: 0.8rem; color: #94a3b8; background: rgba(148,163,184,0.1); padding: 2px 6px; border-radius: 4px; }
    .flight-card__callsign--unknown { opacity: 0.5; }
    .flight-card__country, .flight-card__position { display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem; font-size: 0.85rem; }
    .label { color: #64748b; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .flight-card__data { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 0.75rem; }
    .data-item { display: flex; flex-direction: column; gap: 2px; }
    .data-item .label { font-size: 0.7rem; }
    .data-item .value { font-size: 0.85rem; color: #cbd5e1; font-weight: 600; }
  `],
})
export class FlightCardComponent {
  // BUENA PRÁCTICA: Input con tipo específico (FlightCardData, no any ni FlightState completo)
  // → El componente solo recibe lo que necesita mostrar (Pick<FlightState, ...>)
  @Input({ required: true }) flight!: FlightCardData;

  // Output para notificar al componente Smart cuando se hace click
  // MALO (antes): inyectar Router y navegar desde aquí → acoplamiento.
  // BUENO (ahora): emitir evento, el Smart decide la navegación.
  @Output() cardClicked = new EventEmitter<string>();

  onCardClick(): void {
    this.cardClicked.emit(this.flight.icao24);
  }
}
