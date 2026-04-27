// ============================================================
// FEATURES / AUTH / login.component.ts
// ============================================================
// Página de login simple para demostrar el flujo de autenticación.
// Muestra cómo el guard redirige aquí cuando no hay sesión activa.
// ============================================================

import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="login-page">
      <div class="login-card">
        <div class="login-icon">✈</div>
        <h1>AirTracker</h1>
        <p class="login-subtitle">
          Inicia sesión para acceder al seguimiento de vuelos
        </p>

        <div class="stubby-info">
          <h4>Modo desarrollo con Stubby</h4>
          <p>
            Este botón simula un login real: establece el token
            <code>stubby-dev-token-2024</code> que el interceptor
            <code>authInterceptor</code> adjuntará en cada petición.
            Stubby lo verifica en la cabecera <code>Authorization</code>.
          </p>
        </div>

        <button class="login-btn" (click)="onLogin()">
          🔑 Iniciar sesión (dev mode)
        </button>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: #0f172a;
    }
    .login-card {
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);
      border-radius: 20px; padding: 2.5rem; max-width: 440px; width: 90%;
      text-align: center;
    }
    .login-icon { font-size: 3rem; margin-bottom: 1rem; }
    h1 { color: #e2e8f0; font-size: 1.8rem; font-weight: 800; margin-bottom: 0.5rem; }
    .login-subtitle { color: #64748b; margin-bottom: 1.5rem; }
    .stubby-info {
      background: rgba(99,102,241,0.08); border: 1px solid rgba(99,102,241,0.2);
      border-radius: 12px; padding: 1rem; margin-bottom: 1.5rem; text-align: left;
    }
    .stubby-info h4 { color: #a5b4fc; font-size: 0.85rem; margin-bottom: 0.5rem; }
    .stubby-info p { color: #64748b; font-size: 0.8rem; line-height: 1.5; }
    code { background: rgba(0,0,0,0.3); padding: 1px 5px; border-radius: 4px; font-size: 0.75rem; color: #34d399; }
    .login-btn {
      width: 100%; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border: none; color: white; padding: 14px; border-radius: 10px;
      font-size: 1rem; font-weight: 600; cursor: pointer; transition: opacity 0.2s;
      &:hover { opacity: 0.9; }
    }
  `],
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  onLogin(): void {
    this.authService.login(); // Establece el token para Stubby
    this.router.navigate(['/airports']); // Redirige a la app
  }
}
