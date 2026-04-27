// ============================================================
// SHARED / PIPES / unit-convert.pipe.ts
// ============================================================
// Pipe STANDALONE para convertir valores entre sistema métrico e imperial.
// Se comunica con UnitSystemService para saber el sistema activo.
//
// MALO (antes): hacer la conversión en el componente con métodos:
//   formatVelocity(v: number) { return this.isImperial ? v * 1.944 + ' kt' : v + ' m/s'; }
//   → Lógica de presentación en el componente, no reutilizable, no testeable aisladamente.
// BUENO (ahora): pipe puro (bueno para OnPush y performance) que
//   transforma datos SOLO para la vista, sin alterar el modelo.
//
// NOTA AVANZADA: Al inyectar UnitSystemService, el pipe es "impure"
// cuando el servicio cambia. Lo marcamos pure: false para que Angular
// lo reevalúe cuando cambia el sistema de unidades.
// ============================================================

import { Pipe, PipeTransform, inject } from '@angular/core';
import { UnitSystemService } from '../../core/services/unit-system.service';

// Tipos de unidades que el pipe puede manejar
export type UnitType = 'speed' | 'altitude' | 'verticalRate';

@Pipe({
  name: 'unitConvert',
  standalone: true, // BUENA PRÁCTICA: standalone siempre
  pure: false,      // Necesario porque depende de un servicio externo (UnitSystemService)
                    // MALO: pure:true cuando el pipe depende de estado externo → no se actualiza al cambiar el sistema.
})
export class UnitConvertPipe implements PipeTransform {
  // inject() en lugar de constructor (funciona en pipes standalone)
  private readonly unitSystem = inject(UnitSystemService);

  /**
   * Convierte un valor numérico según el tipo de unidad y el sistema activo.
   *
   * @param value - Valor numérico a convertir (puede ser null)
   * @param type - Tipo de medida: 'speed' | 'altitude' | 'verticalRate'
   * @returns String formateado con valor y unidad
   *
   * Ejemplo en template:
   *   {{ flight.velocity | unitConvert: 'speed' }}
   *   → Métrico:  "243 m/s"
   *   → Imperial: "472 kt"
   */
  transform(value: number | null | undefined, type: UnitType): string {
    if (value === null || value === undefined) return '—'; // Valor desconocido

    const isImperial = this.unitSystem.isImperial(); // Leer Signal actual

    switch (type) {
      case 'speed':
        if (isImperial) {
          // m/s → nudos (knots): multiplicar por 1.94384
          return `${(value * 1.94384).toFixed(1)} kt`;
        }
        return `${value.toFixed(1)} m/s`;

      case 'altitude':
        if (isImperial) {
          // metros → pies: multiplicar por 3.28084
          return `${(value * 3.28084).toFixed(0)} ft`;
        }
        return `${value.toFixed(0)} m`;

      case 'verticalRate':
        if (isImperial) {
          // m/s → ft/min: multiplicar por 196.85
          return `${(value * 196.85).toFixed(0)} ft/min`;
        }
        return `${value.toFixed(2)} m/s`;

      default:
        return `${value}`;
    }
  }
}
