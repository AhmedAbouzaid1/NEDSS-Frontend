import { ReportLocationType } from '../enums/ReportLocationType';

export interface UniversityReportFilter {
  diseaseGroupsIds: number[];
  finalDiseasesIds: number[];
  reportLocationType: ReportLocationType;
  governmentsIds: number[];
  healthAdministrationsIds: number[];
  incidentSourcesIds: number[];
  fromDate: string | null;
  toDate: string | null;
  pageIndex: number;
  pageSize: number;
}

export interface UniversityReportColumn {
  key: string;
  header: string;
}

export interface UniversityReportData {
  totalCount: number;
  columns: UniversityReportColumn[];
  items: Record<string, string | number | null>[];
}

export interface UniversityReportDiseaseGroup {
  id: number;
  arabicName: string;
  englishName: string;
}
