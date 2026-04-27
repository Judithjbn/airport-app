// ============================================================
// SHARED / DIRECTIVES / coordinate.directive.ts
// ============================================================
// Directiva de atributo STANDALONE para estilizar visualmente
// cualquier elemento que muestre coordenadas geográficas.
//
// BUENA PRÁCTICA: Directiva "tonta" → solo aplica estilos/clases,
// no inyecta servicios de negocio, no gestiona estado.
//
// MALO (antes): aplicar estilos inline en cada template:
//   <span style="color: #3b82f6; font-family: monospace">{{ lat }}</span>
//   → Duplicación masiva, difícil de mantener.
// BUENO (ahora): appCoordinate aplicado UNA VEZ en la directiva,
//   reutilizable en cualquier elemento del DOM:
//   <span appCoordinate>{{ lat }}</span>
// ============================================================

import { Directive, ElementRef, OnInit, inject, Input } from '@angular/core';

/**
 * Directiva de atributo que aplica estilos de coordenada
 * (fuente monospace, color azul) al elemento host.
 *
 * Uso: <span appCoordinate>41.2983° N</span>
 * Uso con tipo: <span appCoordinate="longitude">2.08° E</span>
 */
@Directive({
  selector: '[appCoordinate]', // Selector de atributo (no de elemento)
  standalone: true,            // BUENA PRÁCTICA: standalone: true siempre
})
export class CoordinateDirective implements OnInit {
  // inject() moderno en lugar de constructor(private el: ElementRef)
  private readonly el = inject(ElementRef);

  // Input opcional para diferenciar lat/lon con distintos tonos
  // MALO: @Input() type: string → sin tipo específico.
  // BUENO: tipo de unión literal para autocomplete y validación en tiempo de compilación.
  @Input('appCoordinate') coordinateType: 'latitude' | 'longitude' | '' = '';

  ngOnInit(): void {
    const nativeEl: HTMLElement = this.el.nativeElement;

    // Estilos base para CUALQUIER coordenada
    nativeEl.style.fontFamily = "'Courier New', Courier, monospace";
    nativeEl.style.fontWeight = '600';
    nativeEl.style.letterSpacing = '0.05em';

    // Color diferenciado según tipo de coordenada
    if (this.coordinateType === 'latitude') {
      nativeEl.style.color = '#60a5fa'; // Azul más claro → latitud
    } else if (this.coordinateType === 'longitude') {
      nativeEl.style.color = '#34d399'; // Verde azulado → longitud
    } else {
      nativeEl.style.color = '#3b82f6'; // Azul base → genérico
    }

    // Pequeño indicador visual
    nativeEl.style.padding = '0 3px';
    nativeEl.style.borderRadius = '3px';
    nativeEl.style.backgroundColor = 'rgba(59, 130, 246, 0.08)';
  }
}
