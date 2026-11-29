import { Directive, HostBinding, Input, OnChanges } from '@angular/core';
import { PagePermissionService } from '../../services/page-permission.service';

@Directive({
  selector: '[appReportExport]',
})
export class ReportExportDirective implements OnChanges {
  @Input() appReportExport = '';

  private blocked = true;

  constructor(private pagePermission: PagePermissionService) {}

  ngOnChanges(): void {
    this.blocked = !this.pagePermission.canExportReport(this.appReportExport);
  }

  @HostBinding('style.display')
  get display(): string | null {
    return this.blocked ? 'none' : null;
  }

  @HostBinding('attr.aria-hidden')
  get ariaHidden(): string | null {
    return this.blocked ? 'true' : null;
  }
}
