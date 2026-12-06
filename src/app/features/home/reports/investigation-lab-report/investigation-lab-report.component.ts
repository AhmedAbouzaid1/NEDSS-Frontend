import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { InvestigationFormsReportComponent } from '../investigation-forms-report/investigation-forms-report.component';
import { InvestigationFormsReportItem, InvestigationReportEndpoint } from '../investigation-forms-report/investigation-form-field.model';
import { ExportColumn } from '../investigation-forms-report/investigation-forms-excel.service';
import { InvestigationLabColumnsService } from './investigation-lab-columns.service';

@Component({
  selector: 'app-investigation-lab-report',
  templateUrl: '../investigation-forms-report/investigation-forms-report.component.html',
  styleUrls: ['../investigation-forms-report/investigation-forms-report.component.css'],
  providers: [DatePipe],
})
export class InvestigationLabReportComponent extends InvestigationFormsReportComponent {
  private readonly labColumns = inject(InvestigationLabColumnsService);
  override readonly titleKey: string = 'NEDSS.REPORTS_LABELS.InvestigationLabReport';
  protected override readonly reportKey: string = 'investigation-lab-report';
  protected override readonly endpoint: InvestigationReportEndpoint = 'InvestigationLab';
  protected override readonly filePrefix: string = 'investigation-lab';

  protected override isSampleItem(item: InvestigationFormsReportItem): boolean {
    return !!item.form || !!item.lab;
  }

  protected override extraColumns(items: InvestigationFormsReportItem[]): ExportColumn[] {
    return this.labColumns.build(items);
  }
}
