# ✈ AirTracker — Angular 17+ con Buenas Prácticas (v2 — Completo)

---
## Enlace de apuntes de Angular:
 [Craft Notes](https://docs.craft.do/editor/d/87868a2f-0d55-68f6-3444-dcbdad2ddc6b/3069b167-f454-4777-86a8-0334fb1327e4?s=JRcGhNfL5qwreYBDFXWZf1deDRa9Ve8MH3DdXrzGVP4u "Notas complementarias del curso Angular University")


## 📁 Estructura Final (31 archivos TypeScript)

```
src/app/
├── core/
│   ├── guards/
│   │   ├── auth.guard.ts              ← NUEVO: CanActivateFn, Signal isAuthenticated
│   │   └── airport-exists.guard.ts   ← existente: ResolveFn con UrlTree
│   ├── interceptors/
│   │   ├── logging.interceptor.ts    ← NUEVO: tap() + finalize(), mide duración
│   │   ├── auth.interceptor.ts       ← REFACTORIZADO: inject(AuthService), no localStorage
│   │   └── error.interceptor.ts      ← REFACTORIZADO: authService.logout() en 401
│   ├── models/                       ← sin cambios
│   ├── resolvers/
│   │   └── airport.resolver.ts       ← NUEVO: ResolveFn<Airport>, precarga antes de activar
│   ├── services/
│   │   ├── auth.service.ts           ← NUEVO: signal() + computed() + localStorage sync
│   │   ├── airport-data.service.ts   ← REFACTORIZADO: HttpClient + shareReplay + fallback
│   │   ├── flight-parser.util.ts     ← sin cambios
│   │   ├── opensky-api.service.ts    ← sin cambios
│   │   └── unit-system.service.ts    ← sin cambios
│   └── validators/
│       └── flight-filter.validators.ts ← NUEVO: 4 validators (2 simples + 2 cross-field)
├── shared/
│   ├── components/
│   │   ├── layout/
│   │   │   └── shell-layout.component.ts ← NUEVO: layout padre con <router-outlet>
│   │   └── flight-card.component.ts  ← sin cambios
│   ├── directives/                   ← sin cambios
│   └── pipes/                        ← sin cambios
└── features/
    ├── auth/
    │   └── login.component.ts        ← NUEVO: página de login
    ├── flight-filter/
    │   ├── flight-filter.service.ts  ← NUEVO: FormGroup tipado + debounceTime + submitToApi
    │   └── flight-filter-form.component.ts ← NUEVO: Reactive Form con mensajes de error
    ├── airport-list/                 ← actualizado (usa servicio con HttpClient)
    └── airport-detail/
        └── airport-detail.component.ts ← REFACTORIZADO: resolver + combineLatest + filtros

stubby/
└── airport-stubs.yaml               ← NUEVO: mock server con verificación de token Bearer
```

---

## 🧱 PASO 1 — Stubby Mock Server (`stubby/airport-stubs.yaml`)

### ¿Qué es y por qué?

Stubby4J es un servidor HTTP que simula una API real con datos definidos en YAML. Permite desarrollar sin backend real y verificar que los interceptores funcionan correctamente.

### Arrancar

```bash
java -jar stubby4j.jar --data stubby/airport-stubs.yaml --port 8882
```

### Cómo verifica el token

```yaml
- request:
    method: GET
    url: /api/airports
    headers:
      Authorization: Bearer stubby-dev-token-2024  # ← Stubby lo verifica
  response:
    status: 200
    body: '{ "data": [...] }'

# Sin token → 401
- request:
    method: GET
    url: /api/airports
  response:
    status: 401
```

El flujo completo:
```
Angular → [authInterceptor añade token] → Stubby verifica header → 200 OK
Angular → [sin token]                  → Stubby responde 401   → errorInterceptor → /login
```

---

## 🔐 PASO 2 — AuthService (`core/services/auth.service.ts`) — NUEVO

### Problema anterior

```typescript
// MALO: auth.interceptor leía localStorage directamente
const token = localStorage.getItem('auth_token');
// → Acoplado al storage, imposible testear, lógica en el interceptor
```

### Solución: servicio con Signal

```typescript
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _token = signal<string | null>(this._loadFromStorage());

  readonly token = this._token.asReadonly();
  // computed(): se recalcula automáticamente cuando _token cambia
  readonly isAuthenticated = computed(() => this._token() !== null);

  login(): void {
    localStorage.setItem(TOKEN_KEY, 'stubby-dev-token-2024');
    this._token.set('stubby-dev-token-2024'); // Signal + storage en un solo método
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this._token.set(null);
  }

  getToken(): string | null { return this._token(); }
}
```

---

## 🔗 PASO 3 — Tres Interceptores Encadenados

### Registro en orden

```typescript
// app.config.ts
provideHttpClient(
  withInterceptors([
    loggingInterceptor, // 1. Loguea y mide duración
    authInterceptor,    // 2. Añade token Bearer si es /api/
    errorInterceptor,   // 3. Normaliza errores HTTP (401 → logout, etc.)
  ])
)
// Requests: logging → auth → error → HTTP
// Responses: HTTP → error → auth → logging (orden inverso)
```

### loggingInterceptor — NUEVO (tap + finalize)

```typescript
export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
  const startTime = Date.now();

  return next(req).pipe(
    // tap(): efecto secundario sin modificar el stream
    // MALO: suscribirse dentro del interceptor → memory leak
    // BUENO: tap() es declarativo dentro del pipeline
    tap({
      next: (event) => {
        if (event instanceof HttpResponse)
          console.log(`✅ ${event.status} en ${Date.now() - startTime}ms`);
      },
      error: (err) => console.error(`❌ Error en ${Date.now() - startTime}ms`),
    }),
    // finalize(): se ejecuta SIEMPRE (éxito, error O unsubscribe)
    // Como el bloque finally en try/catch/finally
    finalize(() => console.groupEnd())
  );
};
```

### authInterceptor — REFACTORIZADO (usa AuthService)

```typescript
// ANTES: const token = localStorage.getItem('auth_token');
// AHORA:
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService); // ← inject() en interceptor funcional
  const isOurApi = req.url.includes('/api/'); // Solo nuestra API, no OpenSky

  if (!isOurApi) return next(req);

  const token = authService.getToken();
  if (!token) return next(req);

  // Clonar la request (inmutabilidad obligatoria en Angular)
  const authenticatedReq = req.clone({
    headers: req.headers.set('Authorization', `Bearer ${token}`),
  });
  return next(authenticatedReq);
};
```

### errorInterceptor — REFACTORIZADO (logout en 401)

```typescript
// ANTES: solo router.navigate en 401 (no limpiaba el token)
// AHORA:
case 401:
  authService.logout(); // ← Limpia Signal + localStorage
  router.navigate(['/login']);
  break;
```

---

## 🛡️ PASO 4 — authGuard (NUEVO) + Guards Encadenados

```typescript
// core/guards/auth.guard.ts
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // isAuthenticated es un Signal computed() → lectura síncrona
  return authService.isAuthenticated()
    ? true
    : router.createUrlTree(['/login']); // UrlTree > router.navigate() para testabilidad
};
```

### Encadenamiento en rutas

```typescript
// El authGuard está en el padre, aplica a TODAS las rutas hijas
{
  path: 'airports',
  canActivate: [authGuard],         // Si falla → los guards hijos no se ejecutan
  children: [
    { path: ':code', canActivate: [airportExistsGuard], ... }
  ]
}
```

**Regla: guards del padre siempre se ejecutan antes que los del hijo.**

---

## 📦 PASO 5 — Resolver (`core/resolvers/airport.resolver.ts`) — NUEVO

### Guard vs Resolver: diferencia clave

| | Guard (canActivate) | Resolver (resolve) |
|---|---|---|
| ¿Qué decide? | Si se puede navegar (boolean) | Con qué datos navegar |
| ¿Qué devuelve? | `boolean \| UrlTree` | `T` (el dato precargado) |
| ¿Cuándo se ejecuta? | Antes de activar la ruta | Después del guard, antes del componente |
| ¿Para qué sirve? | Proteger rutas | Eliminar spinner inicial |

```typescript
export const airportResolver: ResolveFn<Airport | null> = (route) => {
  const airportService = inject(AirportDataService);
  const code = route.paramMap.get('code') ?? '';

  return airportService.getAirportByCode(code).pipe(
    catchError(() => { router.navigate(['/airports']); return of(null); })
  );
};
```

### Usar los datos en el componente

```typescript
// airport-detail.component.ts
ngOnInit(): void {
  // ANTES: facade.loadAirportDetail() → HTTP → spinner
  // AHORA: datos ya disponibles en route.snapshot.data (el resolver los cargó)
  this.resolvedAirport = this.route.snapshot.data['airport'] ?? null;
  // Solo cargamos los VUELOS (el aeropuerto ya está)
  this.facade.loadAirportDetail(this.airportCode);
}
```

---

## 🏠 PASO 6 — Layout Shell (`shared/components/layout/shell-layout.component.ts`)

### El patrón

```typescript
// Rutas con layout padre
{
  path: 'airports',
  loadComponent: () => import('./shell-layout.component')..., // Padre (navbar+footer)
  children: [
    { path: '',     loadComponent: () => import('./airport-list')...   },
    { path: ':code', loadComponent: () => import('./airport-detail')... },
  ]
}
```

```html
<!-- shell-layout.component.html -->
<nav>...navbar único con AuthService y UnitSystemService...</nav>
<main>
  <router-outlet />  ← aquí se renderizan AirportList o AirportDetail
</main>
<footer>...footer único...</footer>
```

**Ventaja:** Si cambias el navbar, lo cambias en UN solo archivo. Sin duplicación.

---

## 📝 PASO 7 — Reactive Form con Custom Validators

### Definir el FormGroup en el SERVICIO (no en el componente)

```typescript
// flight-filter.service.ts — BUENA PRÁCTICA
readonly form: FlightFilterForm = this.fb.group(
  {
    callsign:    this.fb.control('', [icaoCallsignValidator]),
    minSpeed:    this.fb.control<number | ''>('' as number | '', [noNegativeSpeedValidator, maxSpeedValidator(1200)]),
    maxSpeed:    this.fb.control<number | ''>('' as number | '', [noNegativeSpeedValidator]),
    minAltitude: this.fb.control<number | ''>('' as number | '', [noNegativeSpeedValidator]),
    maxAltitude: this.fb.control<number | ''>('' as number | '', [noNegativeSpeedValidator]),
  },
  {
    validators: [speedRangeValidator, altitudeRangeValidator] // ← Cross-field
  }
);
```

### Tipo 1: ValidatorFn (un solo control)

```typescript
// Formato: AbstractControl → ValidationErrors | null
export const noNegativeSpeedValidator: ValidatorFn = (control) => {
  const value = Number(control.value);
  if (isNaN(value) || control.value === '') return null; // Vacío → no validar
  return value < 0 ? { negativeSpeed: true } : null;
  //                  ↑ objeto con la clave del error para el template
};

// Factory: devuelve un ValidatorFn con parámetro
export function maxSpeedValidator(maxKnots: number): ValidatorFn {
  return (control) => {
    const value = Number(control.value);
    return value > maxKnots
      ? { speedExceeded: { max: maxKnots, actual: value } } // Objeto con contexto
      : null;
  };
}
```

### Tipo 2: Cross-field validator (DOS controles del mismo grupo)

```typescript
// Se aplica al FormGroup: recibe el grupo como AbstractControl
export const speedRangeValidator: ValidatorFn = (group: AbstractControl) => {
  const minControl = group.get('minSpeed');
  const maxControl = group.get('maxSpeed');

  if (!minControl || !maxControl) return null;
  if (minControl.value === '' || maxControl.value === '') return null;

  if (Number(minControl.value) >= Number(maxControl.value)) {
    // También marcar el control maxSpeed con error (para estilar el input)
    maxControl.setErrors({ ...maxControl.errors, speedRangeInvalid: true });
    return { speedRangeInvalid: true }; // Error a nivel de grupo
  }

  // Limpiar si ahora es válido
  if (maxControl.errors?.['speedRangeInvalid']) {
    const { speedRangeInvalid, ...rest } = maxControl.errors;
    maxControl.setErrors(Object.keys(rest).length ? rest : null);
  }
  return null;
};
```

### Template: mostrar errores solo cuando el campo es touched

```html
<!-- REGLA: invalid + touched (el usuario interactuó) -->
@if (isFieldInvalid('callsign')) {
  <div class="error-msg">
    @if (getFieldErrors('callsign')?.['invalidCallsign']) {
      Formato inválido. Usa 3 letras + 1-4 dígitos (ej: BAW234)
    }
  </div>
}

<!-- Error de grupo (cross-field): se lee de form.errors -->
@if (hasGroupError('speedRangeInvalid')) {
  <div class="error-msg--group">
    ⚠️ La velocidad máxima debe ser mayor que la mínima
  </div>
}
```

```typescript
isFieldInvalid(field: string): boolean {
  const c = this.filterService.form.get(field);
  return !!(c?.invalid && c?.touched); // Solo después de interacción del usuario
}

hasGroupError(key: string): boolean {
  return !!(this.filterService.form.errors?.[key] && this.filterService.form.touched);
}
```

---

## ⚡ PASO 8 — Operadores RxJS Completos

| Operador | Dónde se usa | Para qué |
|---|---|---|
| `switchMap` | facade | Cancela la llamada anterior si llega una nueva (anti race condition) |
| `catchError` | facade, servicio | Maneja errores sin romper el stream |
| `takeUntil` | facade | Cancela suscripciones cuando el servicio se destruye (anti memory leak) |
| `tap` | loggingInterceptor | Efecto secundario (log) sin modificar el stream |
| `finalize` | loggingInterceptor | Se ejecuta siempre al terminar (éxito o error) |
| `shareReplay` | airport-data.service | Cache HTTP: 1 sola petición para todos los consumidores |
| `combineLatest` | airport-detail | Combina vuelos + formulario reactivamente |
| `startWith` | airport-detail | Emite valor inicial para que combineLatest funcione desde el inicio |
| `debounceTime` | flight-filter.service | Espera que el usuario deje de escribir antes de filtrar |
| `distinctUntilChanged` | flight-filter.service | No re-filtra si el valor no cambió realmente |
| `map` | varios | Transforma el valor emitido (datos crudos → tipo tipado) |
| `of` | guards, resolver | Convierte un valor en Observable (para fallbacks) |

---

## 🚀 PASO 9 — Arrancar el proyecto

```bash
# Terminal 1: Mock server
java -jar stubby4j.jar --data stubby/airport-stubs.yaml --port 8882

# Terminal 2: Angular
npm install && ng serve

# Abrir: http://localhost:4200
# → Redirige a /login (authGuard activo)
# → Clic "Iniciar sesión" → token guardado → acceso a /airports
```

---

## 📋 Tabla Resumen Total

| Elemento | Archivo | Buena práctica |
|---|---|---|
| `AuthService` | `core/services/auth.service.ts` | Signal, computed, encapsula token |
| `loggingInterceptor` | `core/interceptors/logging.interceptor.ts` | tap() + finalize(), 1 responsabilidad |
| `authInterceptor` | `core/interceptors/auth.interceptor.ts` | inject(AuthService), solo /api/ |
| `errorInterceptor` | `core/interceptors/error.interceptor.ts` | authService.logout() en 401 |
| `authGuard` | `core/guards/auth.guard.ts` | CanActivateFn, Signal isAuthenticated |
| `airportResolver` | `core/resolvers/airport.resolver.ts` | ResolveFn, precarga sin spinner |
| `ShellLayoutComponent` | `shared/components/layout/` | Layout shell con router-outlet hijo |
| `LoginComponent` | `features/auth/login.component.ts` | Flujo de autenticación completo |
| Validators simples | `core/validators/` | ValidatorFn pura, factory pattern |
| Validators cruzados | `core/validators/` | FormGroup validator, cross-field |
| `FlightFilterService` | `features/flight-filter/` | FormGroup en servicio, typed forms |
| `FlightFilterFormComponent` | `features/flight-filter/` | touched antes de mostrar errores |
| Stubby YAML | `stubby/airport-stubs.yaml` | Mock con verificación token Bearer |
| `airport-data.service` | `core/services/` | HttpClient + shareReplay + fallback |
| `combineLatest + startWith` | `airport-detail.component.ts` | Filtrado reactivo combinado |
| `debounceTime + distinct` | `flight-filter.service.ts` | Filtrado eficiente sin spam |
