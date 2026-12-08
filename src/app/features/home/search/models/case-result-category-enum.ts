export enum CaseResultCategoryEnum {
  Confirmed = 1,
  Probable = 2,
  Suspect = 3,
  NotApplicable = 4,
  IndividualUnderObservation = 5,
  Other = 6,
  EpiLinkid = 7,
  ClinicallyCompatible = 8,
  Excluded = 9,
}

export function caseStatusClass(categoryId: number | null | undefined): string {
  switch (categoryId) {
    case CaseResultCategoryEnum.Confirmed:
      return 'case-status-confirmed';
    case CaseResultCategoryEnum.Probable:
    case CaseResultCategoryEnum.EpiLinkid:
    case CaseResultCategoryEnum.ClinicallyCompatible:
      return 'case-status-probable';
    case CaseResultCategoryEnum.Suspect:
    case CaseResultCategoryEnum.IndividualUnderObservation:
      return 'case-status-suspect';
    case CaseResultCategoryEnum.Excluded:
      return 'case-status-excluded';
    default:
      return 'case-status-other';
  }
}
