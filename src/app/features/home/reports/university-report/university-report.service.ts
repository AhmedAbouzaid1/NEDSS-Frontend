import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseAPIService } from 'src/app/core/services/BaseAPI.service';
import { environment } from 'src/environments/environment';
import { UniversityReportData, UniversityReportDiseaseGroup, UniversityReportFilter } from './university-report.model';

interface ApiResponse<T> {
  statusCode: number;
  data: T;
  messages: string[];
}

@Injectable({ providedIn: 'root' })
export class UniversityReportService {
  private readonly baseUrl = environment.baseApiUrl + 'Reports/';

  constructor(private api: BaseAPIService) {}

  getDiseaseGroups(): Observable<ApiResponse<UniversityReportDiseaseGroup[]>> {
    return this.api.get(this.baseUrl + 'GetUniversityReportDiseaseGroups') as Observable<any>;
  }

  getReport(filter: UniversityReportFilter): Observable<ApiResponse<UniversityReportData>> {
    return this.api.post(this.baseUrl + 'GetUniversityReport', filter, false) as Observable<any>;
  }

  getExportData(filter: UniversityReportFilter): Observable<ApiResponse<UniversityReportData>> {
    return this.api.post(this.baseUrl + 'GetUniversityReportExportData', filter, false) as Observable<any>;
  }
}
