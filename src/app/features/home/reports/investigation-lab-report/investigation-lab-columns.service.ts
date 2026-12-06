import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import {
  InvestigationFormField,
  InvestigationFormsReportItem,
  InvestigationLabReportLab,
  InvestigationLabReportTest,
} from '../investigation-forms-report/investigation-form-field.model';
import { ExportColumn, InvestigationFormsExcelService } from '../investigation-forms-report/investigation-forms-excel.service';
import { INVESTIGATION_FORM_FIELDS } from '../investigation-forms-report/investigation-form-fields.generated';

const MEN = 'NEDSS.LAB_VIEW.MENINGITIS_CHECKS.';
const GD = 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.';
const LAB = 'NEDSS.LAB_VIEW.ADD_PATIENT.';

const MENINGITIS_SYMPTOMS: [string, string][] = [
  ['symptomFever', 'fever'],
  ['symptomSevereHeadache', 'severeHeadache'],
  ['symptomNeckStiffness', 'neckStiffness'],
  ['symptomVomiting', 'vomiting'],
  ['symptomConvulsions', 'convulsions'],
  ['symptomConsciousnessDisturbance', 'consciousnessDisturbance'],
  ['symptomPurpuraPetechiae', 'purpuraPetechiae'],
  ['symptomMentalStatusChanges', 'mentalStatusChanges'],
  ['symptomMeningealIrritationSigns', 'meningealIrritationSigns'],
  ['symptomOthers', 'others'],
];

const MENINGITIS_EXTRA_FIELDS: InvestigationFormField[] = [
  {
    key: 'riftValleySampleTaken',
    label: [MEN + 'RIFT_VALLEY_QUESTION'],
    section: [],
    options: { yes: ['NEDSS.COMMON.YES'], no: ['NEDSS.COMMON.NO'] },
  },
  ...MENINGITIS_SYMPTOMS.map(([key, labelKey]) => ({ key, label: [MEN + 'SYMPTOMS.' + labelKey], section: [MEN + 'SYMPTOMS_TITLE'] })),
  { key: 'testsOutsideHospital', label: [MEN + 'TESTS_OUTSIDE_HOSPITAL_TITLE'], section: [MEN + 'LAB_RESULTS_TITLE'], optionPrefix: MEN + 'TESTS_OUTSIDE_HOSPITAL.' },
  { key: 'externalLabType', label: [MEN + 'EXTERNAL_LAB_TYPE_TITLE'], section: [MEN + 'LAB_RESULTS_TITLE'], optionPrefix: MEN + 'EXTERNAL_LAB_TYPE.' },
  {
    key: 'complicationItems',
    label: [MEN + 'COMPLICATION_DETAILS_TITLE'],
    section: [MEN + 'COMPLICATIONS_TITLE'],
    optionPrefix: 'NEDSS.COMPLETE_INVESTEGATION.MENINGEAL.COMPLICATIONS.',
  },
];

const MENINGITIS_IGNORED_KEYS = new Set(['ctOtherText', 'mriOtherText']);

const TEST_FIELDS: { key: keyof InvestigationLabReportTest; label: string; date?: boolean; always?: boolean }[] = [
  { key: 'getSampleDate', label: LAB + 'GET_SAMPLE_DATE', date: true, always: true },
  { key: 'sample', label: LAB + 'SAMPLE', always: true },
  { key: 'sampleSendDate', label: LAB + 'SAMPLE_SEND_DATE', date: true },
  { key: 'sampleDeliveryDate', label: LAB + 'SAMPLE_DELIVERY_DATE', date: true },
  { key: 'labNumber', label: LAB + 'LAB_NUMBER' },
  { key: 'test', label: LAB + 'LAB_TEST', always: true },
  { key: 'result', label: LAB + 'LAB_TEST_RESULT', always: true },
  { key: 'labResultDate', label: LAB + 'RESULT_DATE', date: true },
  { key: 'genotype', label: LAB + 'GENOTYPE' },
  { key: 'geneticNumber', label: LAB + 'GENETIC_NUMBER' },
  { key: 'labDensity', label: LAB + 'LAB_DENSITY' },
];

@Injectable({ providedIn: 'root' })
export class InvestigationLabColumnsService {
  constructor(private translate: TranslateService, private excel: InvestigationFormsExcelService) {}

  build(items: InvestigationFormsReportItem[]): ExportColumn[] {
    return [...this.placeColumns(items), ...this.testColumns(items), ...this.meningitisColumns(items)];
  }

  private placeColumns(items: InvestigationFormsReportItem[]): ExportColumn[] {
    const group = this.translate.instant(GD + 'PLACE_LAB');
    const column = (key: string, header: string, value: (lab: InvestigationLabReportLab) => string): ExportColumn => ({
      key: `lab.place.${key}`,
      group,
      header,
      value: (item) => (item.lab ? value(item.lab) : ''),
    });
    const optional = [
      column('hospital', this.t('HOSPITAL_LAB'), (lab) => this.hospitalLab(lab)),
      column('regional', this.translate.instant(GD + 'REGIONALLAB'), (lab) => lab.regionalLabName ?? ''),
      column('specialGovernment', this.t('SPECIAL_LAB_GOVERNMENT'), (lab) => lab.specialLabGovernmentName ?? ''),
      column('specialAdministration', this.t('SPECIAL_LAB_ADMINISTRATION'), (lab) => lab.specialLabHealthAdministrationName ?? ''),
      column('specialName', this.t('SPECIAL_LAB_NAME'), (lab) => lab.specialLabName ?? ''),
    ].filter((c) => items.some((item) => !!c.value(item)));
    return [column('places', this.translate.instant(GD + 'PLACE_LAB'), (lab) => this.places(lab)), ...optional];
  }

  private testColumns(items: InvestigationFormsReportItem[]): ExportColumn[] {
    const countGroup = this.t('LAB_TESTS');
    const columns: ExportColumn[] = [
      {
        key: 'lab.tests.count',
        group: countGroup,
        header: this.t('LAB_TESTS_COUNT'),
        value: (item) => item.lab?.tests?.length ?? 0,
      },
    ];
    const slots = items.reduce((max, item) => Math.max(max, item.lab?.tests?.length ?? 0), 0);
    for (let slot = 0; slot < slots; slot++) {
      const group = this.t('LAB_TEST_N', { n: slot + 1 });
      for (const field of TEST_FIELDS) {
        const read = (item: InvestigationFormsReportItem) => item.lab?.tests?.[slot]?.[field.key];
        if (!field.always && !items.some((item) => !this.excel.isEmpty(read(item)))) continue;
        columns.push({
          key: `lab.tests.${slot}.${field.key}`,
          group,
          header: this.translate.instant(field.label),
          value: (item) => {
            const value = read(item);
            if (this.excel.isEmpty(value)) return '';
            return field.date ? this.excel.formatDate(`${value}`) : `${value}`;
          },
        });
      }
    }
    return columns;
  }

  private meningitisColumns(items: InvestigationFormsReportItem[]): ExportColumn[] {
    if (!items.some((item) => !!item.lab?.meningitisCheck)) return [];
    const fields = [...(INVESTIGATION_FORM_FIELDS['meningitis-lab'] ?? []), ...MENINGITIS_EXTRA_FIELDS];
    const group = this.t('MENINGITIS_LAB');
    return this.excel.fieldColumns(
      items,
      fields,
      (item) => this.withoutIgnored(item.lab?.meningitisCheck),
      'lab.men.',
      group,
      group
    );
  }

  private withoutIgnored(check: Record<string, any> | null | undefined): Record<string, any> | null {
    if (!check) return null;
    return Object.fromEntries(Object.entries(check).filter(([key]) => !MENINGITIS_IGNORED_KEYS.has(key)));
  }

  private places(lab: InvestigationLabReportLab): string {
    const flags: [boolean | null, string][] = [
      [lab.isCentralLab, 'CENTRALLAB'],
      [lab.isHospitalLab, 'HOSPITALLAB'],
      [lab.isGovernmentLab, 'LAB_GOVERNMENT'],
      [lab.isMalariaLab, 'MALARIA_LAB'],
      [lab.isRegionalLab, 'REGIONALLAB'],
      [lab.isSpecialLab, 'SPECIALLAB'],
    ];
    return flags
      .filter(([on]) => on === true)
      .map(([, key]) => this.translate.instant(GD + key))
      .join('، ');
  }

  private hospitalLab(lab: InvestigationLabReportLab): string {
    if (lab.hospitalLabSelection === 1) return this.t('HOSPITAL_LAB_REPORTING_PLACE');
    if (lab.hospitalLabSelection === 2) return lab.otherHospitalLabName || this.t('HOSPITAL_LAB_OTHER');
    return '';
  }

  private t(key: string, params?: object): string {
    return this.translate.instant(`NEDSS.INVESTIGATION_LAB_REPORT.${key}`, params);
  }
}
