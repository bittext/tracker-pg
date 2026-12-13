import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { browserReloadDeps, isChunkLoadError, reloadForNewBuild } from './util/chunk-reload';
import { provideAnimations } from '@angular/platform-browser/animations';

import { authInterceptor } from './interceptors/auth.interceptor';
import { managementDeskInterceptor } from './interceptors/management-desk.interceptor';
import { swrCacheInterceptor } from './interceptors/swr-cache.interceptor';
import { stepUpInterceptor } from './interceptors/step-up.interceptor';
import { routes } from './app.routes';
import { assertAppNavRegistryValid } from './config/app-nav.config';

assertAppNavRegistryValid();

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withNavigationErrorHandler((nav) => {
        // A tab left open across a deploy asks for lazy files that no longer exist: reload onto the new build.
        if (isChunkLoadError(nav.error) && reloadForNewBuild(nav.url, browserReloadDeps())) {
          return;
        }
        throw nav.error;
      }),
    ),
    provideHttpClient(withInterceptors([authInterceptor, stepUpInterceptor, managementDeskInterceptor, swrCacheInterceptor])),
    provideAnimations(),
  ],
};
