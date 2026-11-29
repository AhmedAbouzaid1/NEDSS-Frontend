import { LoaderComponent } from './../components/loader/loader.component';
import { TranslateModule } from '@ngx-translate/core';
import { SearchPipe } from './../Pipes/search.pipe';
import { HighlighterPipe } from './../Pipes/highlighter.pipe';
import { FilterPipe } from './../Pipes/filter.pipe';
import { PartialLoadingComponent } from './../components/partial-loading/partial-loading.component';
import { PageLoadingComponent } from './../components/page-loading/page-loading.component';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BuildFormComponent } from '../components/build-form/build-form.component';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { BuildFormContainerComponent } from '../components/build-form-container/build-form-container.component';
import { SidebarModule } from 'primeng/sidebar';
import { RedirectComponent } from './components/redirect/redirect.component';
import { AttachemntNamePipe } from '../Pipes/attachemnt-name.pipe';
import { DateTime12hPipe } from '../Pipes/date-time-12h.pipe';
import { NoFutureDateDirective } from './directives/no-future-date.directive';
import { NoFutureNativeDateDirective } from './directives/no-future-native-date.directive';
import { ClearInvalidMinDateDirective } from './directives/clear-invalid-min-date.directive';
import { ScrollIntoViewOnResultsDirective } from './directives/scroll-into-view-on-results.directive';
import { EnterSearchDirective } from './directives/enter-search.directive';
import { DropdownLoadingDirective } from './directives/dropdown-loading.directive';
import { DropdownNoAutofocusFilterDirective } from './directives/dropdown-no-autofocus-filter.directive';
import { DropdownArabicFilterDirective } from './directives/dropdown-arabic-filter.directive';
import { NoNegativeNumberDirective } from './directives/no-negative-number.directive';
import { ShowIfDirective } from './directives/show-if.directive';
import { WriteActionDirective } from './directives/write-action.directive';
import { ReadOnlyFormDirective } from './directives/read-only-form.directive';
import { ReportExportDirective } from './directives/report-export.directive';
import { ReadOnlyBannerComponent } from './components/read-only-banner/read-only-banner.component';
import { RecentDaysNoteComponent } from './components/recent-days-note/recent-days-note.component';
import { MaterialModule } from './material-module';
import { DateFieldComponent } from './components/date-field/date-field.component';
import { RespiratoryDiagnosisPickerComponent } from './components/respiratory-diagnosis-picker/respiratory-diagnosis-picker.component';
@NgModule({
  declarations: [
    RecentDaysNoteComponent,
    PageLoadingComponent,
    PartialLoadingComponent,
    LoaderComponent,
    FilterPipe,
    HighlighterPipe,
    SearchPipe,
    BuildFormComponent,
    BuildFormContainerComponent,
    RedirectComponent,
    AttachemntNamePipe,
    DateTime12hPipe,
    NoFutureDateDirective,
    NoFutureNativeDateDirective,
    ClearInvalidMinDateDirective,
    ScrollIntoViewOnResultsDirective,
    EnterSearchDirective,
    DropdownLoadingDirective,
    DropdownNoAutofocusFilterDirective,
    DropdownArabicFilterDirective,
    NoNegativeNumberDirective,
    ShowIfDirective,
    WriteActionDirective,
    ReadOnlyFormDirective,
    ReportExportDirective,
    ReadOnlyBannerComponent,
    DateFieldComponent,
    RespiratoryDiagnosisPickerComponent,
  ],
  imports: [CommonModule, SidebarModule, TranslateModule, ReactiveFormsModule, FormsModule, MaterialModule],
  exports: [
    RecentDaysNoteComponent,
    PageLoadingComponent,
    PartialLoadingComponent,
    LoaderComponent,
    FilterPipe,
    HighlighterPipe,
    SearchPipe,
    BuildFormContainerComponent,
    BuildFormComponent,
    AttachemntNamePipe,
    DateTime12hPipe,
    NoFutureDateDirective,
    NoFutureNativeDateDirective,
    ClearInvalidMinDateDirective,
    ScrollIntoViewOnResultsDirective,
    EnterSearchDirective,
    DropdownLoadingDirective,
    DropdownNoAutofocusFilterDirective,
    DropdownArabicFilterDirective,
    NoNegativeNumberDirective,
    ShowIfDirective,
    WriteActionDirective,
    ReadOnlyFormDirective,
    ReportExportDirective,
    ReadOnlyBannerComponent,
    DateFieldComponent,
    RespiratoryDiagnosisPickerComponent,
  ],
})
export class SharedModule { }
