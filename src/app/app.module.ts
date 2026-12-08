import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { HttpErrorInterceptor } from './core/interceptors/http-error.interceptor';
import { DateOnlyInterceptor } from './core/interceptors/date-only.interceptor';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AuthModule } from './features/auth/auth.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// import ngx-translate and the http loader
import {
  TranslateLoader,
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { HttpClient } from '@angular/common/http';
import { ToastrModule } from 'ngx-toastr';
import { LOCALE_ID, NgModule, isDevMode } from '@angular/core';
import {
  trigger,
  state,
  style,
  animate,
  transition,
} from '@angular/animations';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { NgSelectModule } from '@ng-select/ng-select';
import { MaterialModule } from './core/shared/material-module';
import { NgMultiSelectDropDownModule } from 'ng-multiselect-dropdown';
import { CommonModule, HashLocationStrategy, LocationStrategy, DatePipe } from '@angular/common';

//import { StringConverterPipe } from './core/Pipes/string-converter.pipe';
import { NgIdleKeepaliveModule } from '@ng-idle/keepalive';
import { ServiceWorkerModule } from '@angular/service-worker';
import { NgDropdownSinglComponent } from './core/components/ng-dropdown-singl/ng-dropdown-singl.component';
import { MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { DatepickerMaxTodayDirective } from './datepicker-max-today.directive';
import { MultiSelectModule } from 'primeng/multiselect';
import { InputTextModule } from 'primeng/inputtext';
import { UserOnboardingComponent } from './features/user-onboarding/user-onboarding.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

import { NgbAccordionModule } from '@ng-bootstrap/ng-bootstrap';
import { NetworkFailureComponent } from './features/errors/network-failure/network-failure.component';
import { SharedModule } from './core/shared/shared.module';
import {
  ConnectionServiceOptions,
  ConnectionServiceOptionsToken,
} from 'angular-connection-service';
import { RouteReuseStrategy } from '@angular/router';
import { AppRouteReuseStrategy } from './core/strategies/app-route-reuse.strategy';
import { ExportAsModule } from 'ngx-export-as';

export const DATE_FORMATS = {
  parse: {
    dateInput: 'YYYY-MM-DD',
  },
  display: {
    dateInput: 'YYYY-MM-DD',
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'LL',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};
import { ImageCropperDialogComponent } from 'src/app/core/components/image-cropper-dialog/image-cropper-dialog.component';
import { NoticePopupComponent } from 'src/app/core/components/notice-popup/notice-popup.component';
@NgModule({
  declarations: [
    AppComponent,
    NgDropdownSinglComponent,
    DatepickerMaxTodayDirective,
    NetworkFailureComponent,
    UserOnboardingComponent,

    // StringConverterPipe,
  ],
  imports: [
    ImageCropperDialogComponent,
    NoticePopupComponent,
    NgbAccordionModule,
    BrowserModule,
    BrowserAnimationsModule,
    ExportAsModule,
    AppRoutingModule,
    HttpClientModule,
    AuthModule,
    MaterialModule,
    FormsModule,
    ReactiveFormsModule,
    CommonModule,
    NgSelectModule,
    NgIdleKeepaliveModule.forRoot(),
    ToastrModule.forRoot({
      preventDuplicates: true,
      countDuplicates: true,
      resetTimeoutOnDuplicate: true,
      includeTitleDuplicates: true,
      maxOpened: 4,
      autoDismiss: true,
    }),
    NgMultiSelectDropDownModule.forRoot(),
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useFactory: (http: HttpClient) => {
          return new TranslateHttpLoader(http, './assets/i18n/', '.json');
        },
        deps: [HttpClient],
      },
    }),
    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: !isDevMode(),
      // Register the ServiceWorker as soon as the application is stable
      // or after 30 seconds (whichever comes first).
      registrationStrategy: 'registerWhenStable:30000',
    }),
    MultiSelectModule,
    InputTextModule,
    ConfirmDialogModule,
    SharedModule,
  ],

  providers: [
    DatePipe,
    { provide: LocationStrategy, useClass: HashLocationStrategy },
    {
      provide: ConnectionServiceOptionsToken,
      useValue: {
        enableHeartbeat: false,
        heartbeatUrl: '',
        heartbeatInterval: 30000,
        heartbeatRetryInterval: 1000,
        requestMethod: 'head',
      } as ConnectionServiceOptions,
    },
    {
      provide: MAT_DATE_FORMATS,
      useValue: DATE_FORMATS,
    },
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: DateOnlyInterceptor,
      multi: true,
    },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: HttpErrorInterceptor,
      multi: true,
    },
    {
      provide: RouteReuseStrategy,
      useClass: AppRouteReuseStrategy,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
export function createTranslateLoader(http: HttpClient) {
  return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}
