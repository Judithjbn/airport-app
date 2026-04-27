// ============================================================
// APP / APP.ROUTES.TS  (REFACTORIZADO)
// ============================================================
// AÑADIDO: /login, ShellLayoutComponent como layout padre,
//          authGuard en rutas protegidas, airportResolver en detalle.
//
// PATRÓN DE LAYOUT:
//   /airports usa ShellLayoutComponent (layout padre con navbar+footer).
//   Las rutas hijas se renderizan en su <router-outlet>.
//   → Estructura visual definida UNA sola vez.
//
// ORDEN DE GUARDS: [authGuard, airportExistsGuard]
//   → Si authGuard falla, airportExistsGuard no se ejecuta.
//
// RESOLVER: airportResolver precarga Airport antes de activar el componente.
// ============================================================

import { Routes } from '@angular/router';
import { airportExistsGuard } from './core/guards/airport-exists.guard';
import { authGuard } from './core/guards/auth.guard';
import { airportResolver } from './core/resolvers/airport.resolver';

export const APP_ROUTES: Routes = [
  { path: '', redirectTo: '/airports', pathMatch: 'full' },

  // Ruta de Login: fuera del shell (sin navbar)
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },

  // Rutas protegidas con layout shell
  {
    path: 'airports',
    canActivate: [authGuard], // Protege TODAS las rutas hijas
    loadComponent: () =>
      import('./shared/components/layout/shell-layout.component').then(
        (m) => m.ShellLayoutComponent
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/airport-list/airport-list.component').then(
            (m) => m.AirportListComponent
          ),
      },
      {
        path: ':code',
        canActivate: [airportExistsGuard],
        resolve: { airport: airportResolver }, // Precarga Airport en route.data
        loadComponent: () =>
          import('./features/airport-detail/airport-detail.component').then(
            (m) => m.AirportDetailComponent
          ),
      },
    ],
  },

  { path: '**', redirectTo: '/airports' },
];
