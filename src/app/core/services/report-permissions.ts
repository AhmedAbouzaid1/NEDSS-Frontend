export const REPORTS_MENU_PAGE_ID = 17;

export interface ReportPermission {
  key: string;
  labelKey: string;
  viewPageId: number;
  exportPageId: number;
}

export const REPORT_PERMISSIONS: ReportPermission[] = [
  { key: 'disease-based-on-gender', labelKey: 'NEDSS.REPORTS_LABELS.DiseseBasedOnGender', viewPageId: 103, exportPageId: 104 },
  { key: 'disease-based-on-result', labelKey: 'NEDSS.REPORTS_LABELS.DiseseBasedOnResult', viewPageId: 105, exportPageId: 106 },
  { key: 'disease-based-on-diagnosis', labelKey: 'NEDSS.REPORTS_LABELS.DiseseBasedOnDiagnosis', viewPageId: 107, exportPageId: 108 },
  { key: 'disease-based-on-age', labelKey: 'NEDSS.REPORTS_LABELS.DiseseBasedOnAge', viewPageId: 109, exportPageId: 110 },
  { key: 'disease-based-on-patient', labelKey: 'NEDSS.REPORTS_LABELS.DiseseBasedOnPatient', viewPageId: 111, exportPageId: 112 },
  { key: 'general-reporting-report', labelKey: 'NEDSS.REPORTS_LABELS.GeneralReportingReport', viewPageId: 100, exportPageId: 101 },
  { key: 'schools-report', labelKey: 'NEDSS.REPORTS_LABELS.SchoolsReport', viewPageId: 113, exportPageId: 114 },
  { key: 'university-report', labelKey: 'NEDSS.REPORTS_LABELS.UniversityReport', viewPageId: 139, exportPageId: 140 },
  { key: 'reported-cases-report', labelKey: 'NEDSS.REPORTS_LABELS.ReportedCasesReport', viewPageId: 115, exportPageId: 116 },
  { key: 'investigation-forms-report', labelKey: 'NEDSS.REPORTS_LABELS.InvestigationFormsReport', viewPageId: 102, exportPageId: 99 },
  { key: 'investigation-lab-report', labelKey: 'NEDSS.REPORTS_LABELS.InvestigationLabReport', viewPageId: 141, exportPageId: 142 },
  { key: 'user-report', labelKey: 'NEDSS.REPORTS_LABELS.UserReports', viewPageId: 117, exportPageId: 118 },
  { key: 'zero-reporting-report', labelKey: 'NEDSS.REPORTS_LABELS.ZeroReportingReport', viewPageId: 119, exportPageId: 120 },
  { key: 'immediate-reporting-report', labelKey: 'NEDSS.REPORTS_LABELS.ImmediateReportingReport', viewPageId: 121, exportPageId: 122 },
  { key: 'diseases-rules-report', labelKey: 'NEDSS.REPORTS_LABELS.DISEASES_RULES_REPORT', viewPageId: 123, exportPageId: 124 },
  { key: 'roles-report', labelKey: 'NEDSS.REPORTS_LABELS.RulesReport', viewPageId: 125, exportPageId: 126 },
  { key: 'notInferring-report', labelKey: 'NEDSS.REPORTS_LABELS.NotInferringReport', viewPageId: 127, exportPageId: 128 },
  { key: 'populations-report', labelKey: 'NEDSS.REPORTS_LABELS.POPULATIONS_REPORT', viewPageId: 129, exportPageId: 130 },
  { key: 'monitorUnitsPreparations-report', labelKey: 'NEDSS.REPORTS_LABELS.MonitorUnitsPeparationsReport', viewPageId: 131, exportPageId: 132 },
  { key: 'monitor-units-report', labelKey: 'NEDSS.REPORTS_LABELS.MonitorUnitsReport', viewPageId: 133, exportPageId: 134 },
  { key: 'monitor-units-team-members-report', labelKey: 'NEDSS.REPORTS_LABELS.MonitorUnitsTeamMembers', viewPageId: 135, exportPageId: 136 },
  { key: 'monitor-units-team-members-details-report', labelKey: 'NEDSS.REPORTS_LABELS.MonitorUnitsTeamDetailsMembers', viewPageId: 137, exportPageId: 138 },
];

export const REPORT_VIEW_PAGE_IDS = REPORT_PERMISSIONS.map((r) => r.viewPageId);

export const REPORT_PAGE_IDS = new Set<number>([
  REPORTS_MENU_PAGE_ID,
  ...REPORT_PERMISSIONS.map((r) => r.viewPageId),
  ...REPORT_PERMISSIONS.map((r) => r.exportPageId),
]);

export function findReportPermission(key: string): ReportPermission | undefined {
  return REPORT_PERMISSIONS.find((r) => r.key === key);
}
