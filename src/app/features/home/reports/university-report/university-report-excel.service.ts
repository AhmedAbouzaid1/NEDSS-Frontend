import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import * as XLSX from 'xlsx-js-style';
import { UniversityReportData } from './university-report.model';

const MAX_CELL_LENGTH = 32000;

@Injectable({ providedIn: 'root' })
export class UniversityReportExcelService {
  constructor(private translate: TranslateService) {}

  export(report: UniversityReportData, headerLines: string[]): void {
    const colCount = report.columns.length;
    const lines = [...headerLines];
    if (report.items.length < report.totalCount) {
      lines.push(this.t('EXPORT_TRUNCATED', { count: report.items.length, total: report.totalCount }));
    }

    const titleRows: (string | number)[][] = [[this.t('TITLE')], [], ...lines.map((line) => [line]), []];
    const headerRowIndex = titleRows.length;
    const headerRow = report.columns.map((c) => c.header);
    const rows = report.items.map((item) => report.columns.map((c) => this.clip(item[c.key])));
    const aoa = [...titleRows, headerRow, ...rows];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = titleRows
      .map((row, r) => ({ row, r }))
      .filter(({ row }) => row.length > 0)
      .map(({ r }) => ({ s: { r, c: 0 }, e: { r, c: colCount - 1 } }));
    ws['!cols'] = headerRow.map((header, i) => ({ wch: this.columnWidth(header, rows.map((r) => r[i])) }));
    ws['!rows'] = [{ hpt: 24 }, ...titleRows.slice(1).map(() => ({})), { hpt: 32 }];
    this.styleSheet(ws, titleRows, headerRowIndex, aoa.length, colCount);

    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: this.isArabic }] } as any;
    XLSX.utils.book_append_sheet(wb, ws, this.isArabic ? 'البيانات' : 'Data');
    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `university-report-${stamp}.xlsx`);
  }

  private get isArabic(): boolean {
    return (this.translate.currentLang || localStorage.getItem('ls.currentLang') || 'ar') === 'ar';
  }

  private t(key: string, params?: object): string {
    return this.translate.instant(`NEDSS.UNIVERSITY_REPORT.${key}`, params);
  }

  private styleSheet(ws: XLSX.WorkSheet, titleRows: (string | number)[][], headerRowIndex: number, rowCount: number, colCount: number) {
    const border = { style: 'thin', color: { rgb: 'BFBFBF' } };
    const borders = { top: border, bottom: border, left: border, right: border };
    const align = this.isArabic ? 'right' : 'left';

    titleRows.forEach((row, r) => {
      if (!row.length) return;
      const cell = ws[XLSX.utils.encode_cell({ r, c: 0 })];
      if (!cell) return;
      cell.s =
        r === 0
          ? { font: { bold: true, sz: 14 }, alignment: { horizontal: 'center', vertical: 'center' } }
          : { font: { bold: true }, alignment: { horizontal: align, vertical: 'center' } };
    });

    for (let r = headerRowIndex; r < rowCount; r++) {
      for (let c = 0; c < colCount; c++) {
        const ref = XLSX.utils.encode_cell({ r, c });
        const cell = ws[ref] ?? (ws[ref] = { t: 's', v: '' });
        cell.s =
          r === headerRowIndex
            ? { font: { bold: true }, fill: { fgColor: { rgb: 'DDEBF7' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: borders }
            : { alignment: { vertical: 'center', wrapText: true }, border: borders };
      }
    }
  }

  private columnWidth(header: string, values: (string | number)[]): number {
    const longest = values.reduce<number>((max, v) => Math.max(max, `${v ?? ''}`.split('\n')[0].length), 0);
    return Math.min(50, Math.max(10, Math.ceil(header.length * 0.8), longest + 2));
  }

  private clip(value: string | number | null | undefined): string | number {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number') return value;
    return value.length > MAX_CELL_LENGTH ? value.slice(0, MAX_CELL_LENGTH) + '…' : value;
  }
}
