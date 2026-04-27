// ============================================================
// MAIN.TS - Punto de entrada de la aplicación
// ============================================================
// bootstrapApplication es el punto de entrada para apps standalone.
// MALO (antes): platformBrowserDynamic().bootstrapModule(AppModule)
// BUENO (ahora): bootstrapApplication(AppComponent, appConfig) → sin módulos
// ============================================================

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig).catch((err) =>
  console.error('Error al iniciar la aplicación:', err)
);
