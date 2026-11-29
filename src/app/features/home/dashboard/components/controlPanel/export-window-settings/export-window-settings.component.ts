import { Component, OnInit } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { UserMessageService } from 'src/app/core/services/user.message.service';
import { LookupsGetterService } from 'src/app/core/services/lookups-getter.service';

@Component({
  selector: 'app-export-window-settings',
  templateUrl: './export-window-settings.component.html',
  styleUrls: ['./export-window-settings.component.css'],
})
export class ExportWindowSettingsComponent implements OnInit {
  enabled = false;
  startTime = '';
  endTime = '';
  cairoNow = '';
  submitted = false;
  saving = false;

  constructor(
    private translateService: TranslateService,
    private userMsg: UserMessageService,
    private lookupsService: LookupsGetterService
  ) {}

  ngOnInit(): void {
    this.lookupsService.getGeneralReportingExportWindow().subscribe(
      (result: any) => this.applyStatus(result?.data),
      () => this.showError('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
    );
  }

  get crossesMidnight(): boolean {
    return !!this.startTime && !!this.endTime && this.startTime > this.endTime;
  }

  get validationError(): string | null {
    if (!this.enabled) return null;
    if (!this.startTime || !this.endTime) return 'NEDSS.HOME.CONTROL_PANEL.EXPORT_WINDOW_REQUIRED';
    if (this.startTime === this.endTime) return 'NEDSS.HOME.CONTROL_PANEL.EXPORT_WINDOW_SAME_TIME';
    return null;
  }

  save(): void {
    this.submitted = true;
    if (this.validationError) return;

    this.saving = true;
    this.lookupsService
      .updateGeneralReportingExportWindow({
        enabled: this.enabled,
        startTime: this.startTime || null,
        endTime: this.endTime || null,
      })
      .subscribe(
        (response: any) => {
          this.saving = false;
          if (response && (response.statusCode == null || response.statusCode === 200)) {
            this.applyStatus(response.data);
            this.submitted = false;
            this.showSuccess();
          } else {
            this.showError('NEDSS.COMMON.SENT_FAILD');
          }
        },
        () => {
          this.saving = false;
          this.showError('NEDSS.COMMON.SENT_FAILD');
        }
      );
  }

  private applyStatus(status: any): void {
    if (!status) return;
    this.enabled = status.enabled === true || status.enabled === 'true';
    this.startTime = status.startTime ?? '';
    this.endTime = status.endTime ?? '';
    this.cairoNow = (status.cairoNow ?? '').substring(11, 16);
  }

  private showSuccess(): void {
    this.translateService
      .get('NEDSS.COMMON.SENT_SUCESSFULLY')
      .subscribe((res: string) => this.userMsg.success(res));
  }

  private showError(key: string): void {
    this.translateService.get(key).subscribe((res: string) => this.userMsg.error(res));
  }
}
