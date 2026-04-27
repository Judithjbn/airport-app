// ============================================================
// CORE / SERVICES / unit-system.service.ts
// ============================================================
// Servicio singleton que gestiona el sistema de unidades activo
// (métrico vs imperial). Lo usará tanto el header (toggle) como
// los pipes de conversión.
//
// BUENA PRÁCTICA: Signal en lugar de BehaviorSubject para estado
// simple que no requiere operadores RxJS.
// MALO (antes): BehaviorSubject<'metric' | 'imperial'> con .next() y .asObservable()
//   → más verboso para estado simple que no compone con otros observables.
// BUENO (ahora): signal() + computed() → sintaxis directa, Angular 17+.
// ============================================================

import { Injectable, signal, computed } from '@angular/core';

export type UnitSystem = 'metric' | 'imperial';

@Injectable({ providedIn: 'root' })
export class UnitSystemService {
  // Signal PRIVADO (escritura restringida al servicio)
  // MALO: hacer el signal público → cualquier componente puede escribirlo.
  // BUENO: privado con método de acción público para controlarlo.
  private readonly _unitSystem = signal<UnitSystem>('metric');

  // Señal de solo lectura expuesta al exterior (readonly Signal<T>)
  readonly unitSystem = this._unitSystem.asReadonly();

  // computed() → valor derivado reactivo sin suscripciones manuales.
  // Se recalcula automáticamente cuando cambia _unitSystem.
  readonly isImperial = computed(() => this._unitSystem() === 'imperial');
  readonly isMetric = computed(() => this._unitSystem() === 'metric');

  /**
   * Alterna entre métrico e imperial.
   * Método de acción: único punto de escritura del estado.
   */
  toggleUnitSystem(): void {
    this._unitSystem.update((current) =>
      current === 'metric' ? 'imperial' : 'metric'
    );
  }

  /**
   * Establece el sistema directamente (útil para persistencia en localStorage).
   */
  setUnitSystem(system: UnitSystem): void {
    this._unitSystem.set(system);
  }
}
