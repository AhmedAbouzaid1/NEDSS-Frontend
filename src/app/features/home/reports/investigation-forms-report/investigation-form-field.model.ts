export interface InvestigationFormField {
  key: string;
  label: string[];
  section: string[];
  options?: Record<string, string[]>;
  optionPrefix?: string;
  optionsRef?: string;
  array?: boolean;
  aliases?: string[];
}

export interface InvestigationFormsReportFilter {
  diseaseGroupId: number;
  reportLocationType: number;
  governmentsIds: number[];
  healthAdministrationsIds: number[];
  incidentSourcesIds: number[];
  fromDate: string | null;
  toDate: string | null;
  isInvestigationDone: boolean | null;
  pageIndex: number;
  pageSize: number;
}

export interface InvestigationFormsReportItem {
  patientId: number;
  fullName: string;
  nationalId: string;
  gender: string;
  age: number;
  ageType: string;
  phoneNo: string;
  incidentGovernmentName: string;
  incidentHealthAdministrationName: string;
  incidentSourceName: string;
  homeGovernmentName: string;
  homeHealthAdministrationName: string;
  homeHealthOfficeName: string;
  caseDiscoveryDate: string;
  createdDate: string;
  finalResult: string;
  finalDiagnosis: string;
  isInvestigationDone: boolean;
  investigationDoneDate: string;
  investigationCompletePercentage: number | null;
  hasForm: boolean;
  form?: Record<string, any> | null;
  lab?: InvestigationLabReportLab | null;
}

export interface InvestigationLabReportTest {
  getSampleDate: string | null;
  sample: string | null;
  sampleSendDate: string | null;
  sampleDeliveryDate: string | null;
  labNumber: string | null;
  test: string | null;
  result: string | null;
  labResultDate: string | null;
  genotype: string | null;
  geneticNumber: string | null;
  labDensity: number | null;
}

export interface InvestigationLabReportLab {
  isCentralLab: boolean | null;
  isHospitalLab: boolean | null;
  hospitalLabSelection: number | null;
  otherHospitalLabName: string | null;
  isGovernmentLab: boolean | null;
  isMalariaLab: boolean | null;
  isRegionalLab: boolean | null;
  regionalLabName: string | null;
  isSpecialLab: boolean | null;
  specialLabGovernmentName: string | null;
  specialLabHealthAdministrationName: string | null;
  specialLabName: string | null;
  tests: InvestigationLabReportTest[];
  meningitisCheck: Record<string, any> | null;
}

export type InvestigationReportEndpoint = 'InvestigationForms' | 'InvestigationLab';

export interface InvestigationFormsReportData {
  diseaseGroupId: number;
  diseaseGroupName: string;
  router: string;
  totalCount: number;
  doneCount: number;
  items: InvestigationFormsReportItem[];
}

export interface InvestigationFormsDiseaseGroup {
  id: number;
  arabicName: string;
  englishName: string;
  router: string;
}
