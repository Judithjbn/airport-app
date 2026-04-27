// ============================================================
// SHARED / COMPONENTS / LAYOUT / shell-layout.component.ts
// ============================================================
// Componente de layout "shell" que actúa como contenedor para
// grupos de rutas que comparten una misma estructura visual.
//
// PATRÓN DE LAYOUT EN ROUTING:
//
//   ANTES (sin layout shell):
//     Cada componente de página definía su propio header, nav, sidebar...
//     → Duplicación masiva de HTML y CSS.
//
//   AHORA (con layout shell):
//     Las rutas hijas se renderizan dentro del <router-outlet> del shell.
//     El shell contiene la estructura común (navbar, sidebar, footer).
//
//   Ejemplo de rutas con layout:
//     {
//       path: 'airports',
//       component: ShellLayoutComponent,  ← Layout padre
//       children: [
//         { path: '', component: AirportListComponent },   ← Ruta hija
//         { path: ':code', component: AirportDetailComponent },
//       ]
//     }
//
// VENTAJA: Si necesitas cambiar el navbar, lo cambias EN UN SOLO LUGAR.
// ============================================================

import {
  Component,
  inject,
  ChangeDetectionStrategy,
  signal,
} from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UnitSystemService } from '../../../core/services/unit-system.service';

@Component({
  selector: 'app-shell-layout',
  standalone: true,
  // RouterOutlet: donde se renderizan las rutas hijas
  // RouterLink / RouterLinkActive: navegación declarativa en el template
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">

      <!-- ── NAVBAR GLOBAL ─────────────────────────────────── -->
      <nav class="shell-nav">
        <a routerLink="/airports" class="shell-nav__logo">
          <span class="logo-icon">✈</span>
          <span class="logo-text">AirTracker</span>
        </a>

        <div class="shell-nav__links">
          <!-- routerLinkActive aplica clase CSS cuando la ruta está activa -->
          <a
            routerLink="/airports"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            class="nav-link"
          >
            Aeropuertos
          </a>
        </div>

        <div class="shell-nav__actions">
          <!-- Toggle unidades: métrico / imperial -->
          <button class="unit-btn" (click)="unitService.toggleUnitSystem()">
            <!-- Signal() → lectura reactiva sin async pipe -->
            @if (unitService.isImperial()) {
              🇺🇸 Imperial
            } @else {
              🌍 Métrico
            }
          </button>

          <!-- Estado de sesión -->
          @if (authService.isAuthenticated()) {
            <button class="logout-btn" (click)="logout()">
              Cerrar sesión
            </button>
          } @else {
            <button class="login-btn" (click)="login()">
              Iniciar sesión (Dev)
            </button>
          }
        </div>
      </nav>

      <!-- ── MAIN CONTENT: aquí se renderizan las rutas hijas ── -->
      <!-- router-outlet es el PUNTO DE INSERCIÓN del layout -->
      <main class="shell-main">
        <router-outlet />
      </main>

      <!-- ── FOOTER GLOBAL ──────────────────────────────────── -->
      <footer class="shell-footer">
        <span>AirTracker · Datos: OpenSky Network · Mock: Stubby4J</span>
        <!-- Estado del token para desarrollo -->
        <span class="dev-badge">
          Token: {{ authService.isAuthenticated() ? '✅ activo' : '❌ sin sesión' }}
        </span>
      </footer>
    </div>
  `,
  styles: [`
    .shell { display: flex; flex-direction: column; min-height: 100vh; background: #0f172a; }

    .shell-nav {
      display: flex; align-items: center; gap: 1.5rem;
      padding: 0 2rem; height: 60px;
      background: rgba(15,23,42,0.95); border-bottom: 1px solid rgba(255,255,255,0.06);
      backdrop-filter: blur(10px); position: sticky; top: 0; z-index: 100;
    }
    .shell-nav__logo {
      display: flex; align-items: center; gap: 0.5rem;
      text-decoration: none; color: #6366f1; font-weight: 800; font-size: 1.1rem;
    }
    .logo-icon { font-size: 1.3rem; }
    .shell-nav__links { display: flex; gap: 1rem; flex: 1; }
    .nav-link {
      color: #64748b; text-decoration: none; font-size: 0.9rem;
      padding: 4px 12px; border-radius: 6px; transition: all 0.2s;
      &:hover { color: #e2e8f0; background: rgba(255,255,255,0.05); }
      &.active { color: #a5b4fc; background: rgba(99,102,241,0.1); }
    }
    .shell-nav__actions { display: flex; gap: 0.75rem; align-items: center; }
    .unit-btn {
      background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.2);
      color: #a5b4fc; padding: 6px 12px; border-radius: 20px; cursor: pointer;
      font-size: 0.8rem;
    }
    .login-btn {
      background: rgba(99,102,241,0.2); border: 1px solid rgba(99,102,241,0.3);
      color: #a5b4fc; padding: 6px 14px; border-radius: 8px; cursor: pointer;
      font-size: 0.8rem;
    }
    .logout-btn {
      background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2);
      color: #fca5a5; padding: 6px 14px; border-radius: 8px; cursor: pointer;
      font-size: 0.8rem;
    }

    .shell-main { flex: 1; }

    .shell-footer {
      display: flex; justify-content: space-between; align-items: center;
      padding: 0.75rem 2rem; background: rgba(0,0,0,0.2);
      border-top: 1px solid rgba(255,255,255,0.05);
      font-size: 0.75rem; color: #334155;
    }
    .dev-badge { color: #475569; font-family: monospace; }
  `],
})
export class ShellLayoutComponent {
  readonly authService = inject(AuthService);
  readonly unitService = inject(UnitSystemService);

  login(): void {
    this.authService.login();
  }

  logout(): void {
    this.authService.logout();
  }
}
