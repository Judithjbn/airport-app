// ============================================================
// APP / APP.COMPONENT.TS  (SIMPLIFICADO)
// ============================================================
// El componente raíz ahora es MÍNIMO: solo contiene el <router-outlet>.
// La navegación, navbar y footer están en ShellLayoutComponent.
//
// MALO (antes): AppComponent tenía navbar → duplicado con ShellLayoutComponent.
// BUENO (ahora): AppComponent solo es el punto de entrada del router.
// El shell layout se carga como componente de la ruta /airports.
// ============================================================

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
  styles: [`
    :host { display: block; min-height: 100vh; background: #0f172a; }
  `],
})
export class AppComponent {}
