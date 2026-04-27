// ============================================================
// CORE / VALIDATORS / flight-filter.validators.ts
// ============================================================
// Validadores personalizados para el formulario de filtros de vuelo.
//
// DOS TIPOS DE CUSTOM VALIDATORS:
//
//   1. ValidatorFn → valida UN solo FormControl
//      Ej: minSpeedValidator(min) → el control de velocidad mínima
//
//   2. ValidatorFn (sobre FormGroup) → valida DOS controles relacionados
//      Ej: speedRangeValidator → velocidad mínima < velocidad máxima
//      Esto se llama "cross-field validation" o "group validator".
//
// BUENA PRÁCTICA:
//   - Los validadores son FUNCIONES PURAS (sin inyección, sin side effects).
//   - Devuelven null si válido, o un objeto { clave: true } si inválido.
//   - El template lee esos errores con form.get('campo').errors?.['clave'].
//
// MALO (antes): lógica de validación inline en el componente con ifs en ngSubmit.
// BUENO (ahora): validadores declarativos en FormControl/FormGroup.
// ============================================================

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// ============================================================
// TIPO 1: Validador de un solo control (ValidatorFn)
// ============================================================

/**
 * Valida que la velocidad mínima no sea negativa.
 * Devuelve null si válido, { negativeSpeed: true } si inválido.
 *
 * Uso en FormControl:
 *   minSpeed: new FormControl(0, [Validators.required, noNegativeSpeedValidator])
 */
export const noNegativeSpeedValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = control.value;

  // Si no hay valor (campo vacío), no validamos aquí (Validators.required lo cubre)
  if (value === null || value === undefined || value === '') return null;

  const numValue = Number(value);
  if (isNaN(numValue)) return { notANumber: true };

  return numValue < 0
    ? { negativeSpeed: true } // ← Clave del error que leerá el template
    : null;
};

/**
 * Fábrica de validadores: genera un ValidatorFn que verifica un máximo.
 * Ejemplo de validador parametrizable (factory pattern).
 *
 * Uso: new FormControl(0, [maxSpeedValidator(1000)])
 *
 * NOTA: esto se llama "validator factory" → devuelve un ValidatorFn.
 */
export function maxSpeedValidator(maxKnots: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = Number(control.value);
    if (isNaN(value) || control.value === '') return null;
    return value > maxKnots
      ? { speedExceeded: { max: maxKnots, actual: value } } // Objeto con contexto
      : null;
  };
}

/**
 * Valida que el callsign siga el formato ICAO (3 letras + 1-4 dígitos).
 * Ejemplo: BAW234, IBE3142, AFR1
 */
export const icaoCallsignValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = control.value as string;
  if (!value) return null; // Campo opcional

  // Regex ICAO: 3 letras mayúsculas + 1 a 4 dígitos
  const icaoPattern = /^[A-Z]{3}\d{1,4}$/;
  return icaoPattern.test(value.toUpperCase())
    ? null
    : { invalidCallsign: true };
};

// ============================================================
// TIPO 2: Cross-field validator (valida DOS controles a la vez)
// Se aplica al FormGroup, no a un FormControl individual.
// ============================================================

/**
 * Validador cruzado de rango de velocidad.
 * Verifica que velocidad mínima < velocidad máxima.
 *
 * CÓMO FUNCIONA:
 *   - Se aplica al FormGroup: new FormGroup({...}, { validators: [speedRangeValidator] })
 *   - Recibe el FormGroup como AbstractControl
 *   - Accede a los dos controles con control.get('campo')
 *   - Si hay error, lo pone en el FormGroup (no en un control individual)
 *   - El template lo lee con form.errors?.['speedRangeInvalid']
 *
 * MALO (antes): comparar los valores en ngSubmit con un if → validación tardía,
 *   el formulario parece válido hasta que el usuario hace submit.
 * BUENO (ahora): error reactivo en tiempo real mientras el usuario escribe.
 */
export const speedRangeValidator: ValidatorFn = (
  group: AbstractControl
): ValidationErrors | null => {
  // Accedemos a los controles hijos del FormGroup
  const minControl = group.get('minSpeed');
  const maxControl = group.get('maxSpeed');

  // Si alguno no existe o está vacío, no validamos el rango
  if (!minControl || !maxControl) return null;
  if (minControl.value === '' || maxControl.value === '') return null;

  const minVal = Number(minControl.value);
  const maxVal = Number(maxControl.value);

  if (isNaN(minVal) || isNaN(maxVal)) return null;

  // Error si mínimo >= máximo
  if (minVal >= maxVal) {
    // IMPORTANTE: marcar el control "maxSpeed" también con error
    // para que el template pueda aplicar estilos al input correcto.
    maxControl.setErrors({
      ...maxControl.errors, // Preservar errores existentes (required, etc.)
      speedRangeInvalid: true,
    });
    return { speedRangeInvalid: true }; // Error también a nivel de grupo
  }

  // Si antes había el error de rango, limpiarlo ahora que es válido
  if (maxControl.errors?.['speedRangeInvalid']) {
    const { speedRangeInvalid, ...remainingErrors } = maxControl.errors;
    // Si no quedan más errores, setErrors(null) limpia el estado
    maxControl.setErrors(Object.keys(remainingErrors).length ? remainingErrors : null);
  }

  return null; // Válido
};

/**
 * Validador cruzado de rango de altitud.
 * Mismo patrón que speedRangeValidator pero para altMin/altMax.
 */
export const altitudeRangeValidator: ValidatorFn = (
  group: AbstractControl
): ValidationErrors | null => {
  const minControl = group.get('minAltitude');
  const maxControl = group.get('maxAltitude');

  if (!minControl || !maxControl) return null;
  if (minControl.value === '' || maxControl.value === '') return null;

  const minVal = Number(minControl.value);
  const maxVal = Number(maxControl.value);

  if (isNaN(minVal) || isNaN(maxVal)) return null;

  if (minVal >= maxVal) {
    maxControl.setErrors({ ...maxControl.errors, altRangeInvalid: true });
    return { altRangeInvalid: true };
  }

  if (maxControl.errors?.['altRangeInvalid']) {
    const { altRangeInvalid, ...rest } = maxControl.errors;
    maxControl.setErrors(Object.keys(rest).length ? rest : null);
  }

  return null;
};
