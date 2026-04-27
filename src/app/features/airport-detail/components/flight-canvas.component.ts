// ============================================================
// FEATURES / AIRPORT-DETAIL / COMPONENTS / flight-canvas.component.ts
// ============================================================
// Componente DUMB para el CANVAS (Fase 2).
// Recibe aeropuerto y lista de vuelos como @Input y renderiza
// el canvas sin saber NADA de cómo se obtuvieron los datos.
//
// BUENA PRÁCTICA: Toda la lógica de canvas (escalado, dibujo)
// está encapsulada aquí, no en el componente Smart ni en el facade.
// ============================================================

import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Airport } from '../../../core/models/airport.model';
import { FlightPosition } from '../../../core/models/flight.model';

// Dimensiones del canvas en píxeles
const CANVAS_W = 600;
const CANVAS_H = 500;

// Colores del tema
const COLOR_AIRPORT = '#f59e0b';  // Amarillo dorado para el aeropuerto
const COLOR_FLIGHT  = '#60a5fa';  // Azul para los aviones
const COLOR_BG      = '#0f172a';  // Fondo oscuro
const COLOR_GRID    = '#1e293b';  // Líneas de cuadrícula

@Component({
  selector: 'app-flight-canvas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="canvas-wrapper">
      <div class="canvas-legend">
        <span class="legend-item legend-item--airport">✈ Aeropuerto</span>
        <span class="legend-item legend-item--flight">● Avión en vuelo</span>
      </div>
      <!-- #canvasEl → referencia al elemento nativo via @ViewChild -->
      <canvas
        #canvasEl
        [width]="CANVAS_W"
        [height]="CANVAS_H"
        class="radar-canvas"
        (mousemove)="onMouseMove($event)"
        (mouseleave)="onMouseLeave()"
      ></canvas>
      <!-- Tooltip: @if nativo Angular 17+ -->
      @if (tooltip) {
        <div class="canvas-tooltip" [style.left.px]="tooltip.x" [style.top.px]="tooltip.y">
          <strong>{{ tooltip.icao24 }}</strong>
          @if (tooltip.callsign) { <span>{{ tooltip.callsign }}</span> }
        </div>
      }
    </div>
  `,
  styles: [`
    .canvas-wrapper { position: relative; display: inline-block; }
    .radar-canvas { border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); display: block; }
    .canvas-legend { display: flex; gap: 1rem; margin-bottom: 0.5rem; }
    .legend-item { font-size: 0.8rem; }
    .legend-item--airport { color: #f59e0b; }
    .legend-item--flight { color: #60a5fa; }
    .canvas-tooltip {
      position: absolute;
      background: rgba(15,23,42,0.95);
      border: 1px solid rgba(99,102,241,0.4);
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 0.8rem;
      color: #e2e8f0;
      pointer-events: none;
      white-space: nowrap;
      transform: translate(10px, -50%);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
  `],
})
export class FlightCanvasComponent implements AfterViewInit, OnChanges {
  // @ViewChild para acceder al elemento <canvas> del DOM
  @ViewChild('canvasEl') canvasRef!: ElementRef<HTMLCanvasElement>;

  @Input({ required: true }) airport!: Airport;
  @Input() flights: FlightPosition[] = [];

  // Constantes públicas para el template
  readonly CANVAS_W = CANVAS_W;
  readonly CANVAS_H = CANVAS_H;

  // Estado local del tooltip (Signal sería también válido aquí)
  tooltip: { x: number; y: number; icao24: string; callsign: string | null } | null = null;

  // Referencia al contexto 2D del canvas
  private ctx!: CanvasRenderingContext2D;

  // Posiciones escaladas en píxeles (para el hit-test del tooltip)
  private renderedFlights: Array<{ x: number; y: number; flight: FlightPosition }> = [];

  ngAfterViewInit(): void {
    // Obtenemos el contexto 2D solo una vez (no en cada render)
    this.ctx = this.canvasRef.nativeElement.getContext('2d')!;
    this.renderCanvas();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Re-renderizar cuando cambien los inputs
    if (this.ctx && (changes['flights'] || changes['airport'])) {
      this.renderCanvas();
    }
  }

  // ============================================================
  // LÓGICA DE CANVAS
  // ============================================================

  private renderCanvas(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // 1. Limpiar y fondo
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    this.drawGrid(ctx);

    if (!this.airport || !this.flights.length) return;

    // 2. Calcular bounding box de todos los puntos (aeropuerto + vuelos)
    const bounds = this.calculateBounds();

    // 3. Función de escalado: coordenadas geo → píxeles canvas
    // BUENA PRÁCTICA: función pura local, fácil de testear
    const toPixel = (lat: number, lon: number): [number, number] => {
      const PADDING = 40; // Margen interior del canvas en px
      const x = PADDING + ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * (CANVAS_W - 2 * PADDING);
      const y = PADDING + ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * (CANVAS_H - 2 * PADDING);
      return [x, y];
    };

    // 4. Dibujar vuelos
    this.renderedFlights = [];
    for (const flight of this.flights) {
      if (flight.longitude === null || flight.latitude === null) continue;
      const [fx, fy] = toPixel(flight.latitude, flight.longitude);
      this.drawFlight(ctx, fx, fy, flight.true_track);
      this.renderedFlights.push({ x: fx, y: fy, flight });
    }

    // 5. Dibujar aeropuerto encima (tiene prioridad visual)
    const [ax, ay] = toPixel(
      this.airport.coordinates.latitude,
      this.airport.coordinates.longitude
    );
    this.drawAirport(ctx, ax, ay);
  }

  /** Dibuja un avión (círculo + triángulo de dirección) */
  private drawFlight(ctx: CanvasRenderingContext2D, x: number, y: number, track: number | null): void {
    ctx.save();
    ctx.translate(x, y);
    if (track !== null) ctx.rotate((track * Math.PI) / 180);

    // Círculo base
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLOR_FLIGHT;
    ctx.fill();

    // Triángulo de dirección
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-4, 2);
    ctx.lineTo(4, 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(96, 165, 250, 0.6)';
    ctx.fill();

    ctx.restore();
  }

  /** Dibuja el aeropuerto (estrella de 4 puntas / cruz) */
  private drawAirport(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const size = 12;
    ctx.strokeStyle = COLOR_AIRPORT;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    // Cruz horizontal
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x + size, y);
    ctx.stroke();

    // Cruz vertical
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y + size);
    ctx.stroke();

    // Círculo exterior
    ctx.beginPath();
    ctx.arc(x, y, size * 0.7, 0, Math.PI * 2);
    ctx.strokeStyle = COLOR_AIRPORT;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /** Cuadrícula de fondo */
  private drawGrid(ctx: CanvasRenderingContext2D): void {
    ctx.strokeStyle = COLOR_GRID;
    ctx.lineWidth = 0.5;
    const step = 50;
    for (let x = 0; x < CANVAS_W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke();
    }
    for (let y = 0; y < CANVAS_H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke();
    }
  }

  /** Calcula el bounding box de todos los elementos a renderizar */
  private calculateBounds() {
    const lats = [
      this.airport.coordinates.latitude,
      ...this.flights.filter(f => f.latitude !== null).map(f => f.latitude as number),
    ];
    const lons = [
      this.airport.coordinates.longitude,
      ...this.flights.filter(f => f.longitude !== null).map(f => f.longitude as number),
    ];

    // Añadir un margen del 10% para que los puntos no queden al borde
    const latRange = Math.max(...lats) - Math.min(...lats);
    const lonRange = Math.max(...lons) - Math.min(...lons);
    const margin = 0.1;

    return {
      minLat: Math.min(...lats) - latRange * margin,
      maxLat: Math.max(...lats) + latRange * margin,
      minLon: Math.min(...lons) - lonRange * margin,
      maxLon: Math.max(...lons) + lonRange * margin,
    };
  }

  // ============================================================
  // INTERACCIÓN: Tooltip al hacer hover sobre vuelos
  // ============================================================

  onMouseMove(event: MouseEvent): void {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    // Hit-test: buscar el vuelo más cercano al cursor (radio 15px)
    const HIT_RADIUS = 15;
    const hit = this.renderedFlights.find(
      (r) => Math.hypot(r.x - mouseX, r.y - mouseY) < HIT_RADIUS
    );

    this.tooltip = hit
      ? { x: hit.x, y: hit.y, icao24: hit.flight.icao24, callsign: hit.flight.callsign }
      : null;
  }

  onMouseLeave(): void {
    this.tooltip = null;
  }
}
