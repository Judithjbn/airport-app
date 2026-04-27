// ============================================================
// FEATURES / FLIGHT-FILTER / flight-filter-form.component.ts
// ============================================================
// Componente SMART que muestra el formulario reactivo de filtros.
// Recibe el FlightFilterService (Facade del formulario) por providers.
//
// BUENA PRÁCTICA:
//   El FormGroup se define en el SERVICIO (FlightFilterService),
//   el componente solo lo usa con [formGroup]="filterService.form".
//   → El componente no sabe nada de validadores, solo presenta el formulario.
//
// FORMULARIO REACTIVO vs TEMPLATE-DRIVEN:
//   Template-driven: [(ngModel)], validaciones en el HTML → difícil de testear.
//   Reactivo:        FormGroup/FormControl en .ts → testeable, tipado, declarativo.
// ============================================================

import {
  Component,
  Output,
  EventEmitter,
  inject,
  ChangeDetectionStrategy,
  OnInit,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FlightFilterService } from './flight-filter.service';

@Component({
  selector: 'app-flight-filter-form',
  standalone: true,
  imports: [ReactiveFormsModule], // Necesario para [formGroup], formControlName
  providers: [FlightFilterService], // El servicio vive en el scope de este componente
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="filter-panel">
      <div class="filter-panel__header">
        <h4>Filtrar vuelos</h4>
        <button type="button" class="reset-btn" (click)="onReset()">
          Limpiar filtros
        </button>
      </div>

      <!-- [formGroup]: conecta el template con el FormGroup del servicio -->
      <!-- El formulario NO tiene (ngSubmit) para filtros → filtrado reactivo en tiempo real -->
      <form [formGroup]="filterService.form" (ngSubmit)="onSubmitToApi()" class="filter-form" novalidate>

        <!-- ── Campo: Callsign ──────────────────────────────────── -->
        <div class="field-group">
          <label for="callsign">Callsign (ej: BAW234)</label>
          <input
            id="callsign"
            type="text"
            formControlName="callsign"
            placeholder="IBE3142, AFR1..."
            [class.field--error]="isFieldInvalid('callsign')"
          />
          <!-- Mensaje de error: solo se muestra si el campo fue "tocado" (touched) -->
          <!-- BUENA PRÁCTICA: NO mostrar errores hasta que el usuario interactúe -->
          @if (isFieldInvalid('callsign')) {
            <div class="error-msg">
              @if (getFieldErrors('callsign')?.['invalidCallsign']) {
                Formato inválido. Usa 3 letras + 1-4 dígitos (ej: BAW234)
              }
            </div>
          }
        </div>

        <!-- ── Campo: País de origen ────────────────────────────── -->
        <div class="field-group">
          <label for="country">País de origen</label>
          <input
            id="country"
            type="text"
            formControlName="country"
            placeholder="Spain, France..."
            [class.field--error]="isFieldInvalid('country')"
          />
          @if (isFieldInvalid('country')) {
            <div class="error-msg">
              @if (getFieldErrors('country')?.['minlength']) {
                Mínimo 2 caracteres
              }
            </div>
          }
        </div>

        <!-- ── Rango de velocidad (cross-field validation) ──────── -->
        <fieldset class="range-group">
          <legend>Velocidad (m/s)</legend>

          <div class="range-inputs">
            <!-- Velocidad mínima -->
            <div class="field-group">
              <label for="minSpeed">Mínima</label>
              <input
                id="minSpeed"
                type="number"
                formControlName="minSpeed"
                min="0"
                [class.field--error]="isFieldInvalid('minSpeed')"
              />
              @if (isFieldInvalid('minSpeed')) {
                <div class="error-msg">
                  @if (getFieldErrors('minSpeed')?.['negativeSpeed']) {
                    No puede ser negativa
                  }
                  @if (getFieldErrors('minSpeed')?.['speedExceeded']) {
                    Máximo 1200 kt
                  }
                </div>
              }
            </div>

            <!-- Velocidad máxima -->
            <div class="field-group">
              <label for="maxSpeed">Máxima</label>
              <input
                id="maxSpeed"
                type="number"
                formControlName="maxSpeed"
                min="0"
                [class.field--error]="isFieldInvalid('maxSpeed') || hasGroupError('speedRangeInvalid')"
              />
              @if (isFieldInvalid('maxSpeed')) {
                <div class="error-msg">
                  @if (getFieldErrors('maxSpeed')?.['negativeSpeed']) {
                    No puede ser negativa
                  }
                </div>
              }
            </div>
          </div>

          <!-- Error de GRUPO (cross-field): la velocidad máxima debe ser mayor que la mínima -->
          <!-- Este error se lee del FormGroup, no de un control individual -->
          @if (hasGroupError('speedRangeInvalid')) {
            <div class="error-msg error-msg--group">
              ⚠️ La velocidad máxima debe ser mayor que la mínima
            </div>
          }
        </fieldset>

        <!-- ── Rango de altitud (cross-field validation) ─────────── -->
        <fieldset class="range-group">
          <legend>Altitud geométrica (m)</legend>

          <div class="range-inputs">
            <div class="field-group">
              <label for="minAlt">Mínima</label>
              <input
                id="minAlt"
                type="number"
                formControlName="minAltitude"
                min="0"
                [class.field--error]="isFieldInvalid('minAltitude')"
              />
            </div>

            <div class="field-group">
              <label for="maxAlt">Máxima</label>
              <input
                id="maxAlt"
                type="number"
                formControlName="maxAltitude"
                min="0"
                [class.field--error]="isFieldInvalid('maxAltitude') || hasGroupError('altRangeInvalid')"
              />
            </div>
          </div>

          @if (hasGroupError('altRangeInvalid')) {
            <div class="error-msg error-msg--group">
              ⚠️ La altitud máxima debe ser mayor que la mínima
            </div>
          }
        </fieldset>

        <!-- ── Submit: envía filtros a la API Stubby ──────────────── -->
        <button
          type="submit"
          class="submit-btn"
          [disabled]="filterService.form.invalid"
        >
          Aplicar filtros en servidor
        </button>

      </form>
    </div>
  `,
  styles: [`
    .filter-panel {
      background: rgba(255,255,255,0.03);
      border: 1px solid rgba(255,255,255,0.07);
      border-radius: 12px;
      padding: 1.25rem;
      margin-bottom: 1.5rem;
    }
    .filter-panel__header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 1rem;
    }
    .filter-panel__header h4 { color: #e2e8f0; font-size: 0.95rem; }
    .reset-btn {
      background: none; border: 1px solid rgba(255,255,255,0.1);
      color: #64748b; font-size: 0.8rem; padding: 4px 10px; border-radius: 6px;
      cursor: pointer;
      &:hover { color: #94a3b8; }
    }
    .filter-form { display: flex; flex-direction: column; gap: 1rem; }
    .field-group { display: flex; flex-direction: column; gap: 4px; }
    .field-group label { font-size: 0.75rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
    input[type="text"], input[type="number"] {
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      color: #e2e8f0; padding: 8px 12px; border-radius: 8px; font-size: 0.9rem;
      outline: none; transition: border-color 0.2s;
      &:focus { border-color: rgba(99,102,241,0.5); }
    }
    .field--error { border-color: rgba(239,68,68,0.5) !important; }
    .error-msg {
      font-size: 0.75rem; color: #f87171; padding: 4px 0;
    }
    .error-msg--group {
      padding: 6px 10px; background: rgba(239,68,68,0.08);
      border-radius: 6px; margin-top: 4px;
    }
    .range-group {
      border: 1px solid rgba(255,255,255,0.07); border-radius: 8px;
      padding: 0.75rem; background: rgba(0,0,0,0.1);
    }
    legend { color: #64748b; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; padding: 0 4px; }
    .range-inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem; }
    .submit-btn {
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border: none; color: white; padding: 10px; border-radius: 8px;
      cursor: pointer; font-weight: 600; font-size: 0.9rem; transition: opacity 0.2s;
      &:disabled { opacity: 0.4; cursor: not-allowed; }
      &:hover:not(:disabled) { opacity: 0.9; }
    }
  `],
})
export class FlightFilterFormComponent implements OnInit {
  // El servicio se provee en este componente → comparte scope con el template
  readonly filterService = inject(FlightFilterService);

  @Output() filtersApplied = new EventEmitter<void>();

  ngOnInit(): void {
    // El filtrado reactivo se activa automáticamente al cambiar el formulario.
    // El componente padre (Smart) se suscribirá a filterService.filteredFlights$.
  }

  onSubmitToApi(): void {
    if (this.filterService.form.valid) {
      this.filterService.submitFiltersToApi().subscribe({
        next: () => this.filtersApplied.emit(),
        error: (err) => console.error(err),
      });
    }
  }

  onReset(): void {
    this.filterService.resetFilters();
  }

  // ── Helpers para el template (lógica de presentación de errores) ──

  /**
   * ¿Debe mostrarse el error de este campo?
   * Solo se muestra si el campo ha sido TOCADO (touched) Y tiene errores.
   *
   * BUENA PRÁCTICA: NO mostrar errores hasta que el usuario interactúe.
   * → touched: el usuario hizo focus y blur al menos una vez.
   * → dirty:   el usuario cambió el valor (más agresivo, menos UX).
   */
  isFieldInvalid(fieldName: string): boolean {
    const control = this.filterService.form.get(fieldName);
    return !!(control?.invalid && control?.touched);
  }

  /** Obtiene los errores de un control para mostrar en el template */
  getFieldErrors(fieldName: string) {
    return this.filterService.form.get(fieldName)?.errors;
  }

  /**
   * ¿Tiene el FormGroup un error de validación cruzada?
   * Los errores del grupo se leen de form.errors (no de un control).
   */
  hasGroupError(errorKey: string): boolean {
    return !!(
      this.filterService.form.errors?.[errorKey] &&
      this.filterService.form.touched // Solo después de interacción
    );
  }
}
