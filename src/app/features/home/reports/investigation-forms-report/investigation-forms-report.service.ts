import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseAPIService } from 'src/app/core/services/BaseAPI.service';
import { environment } from 'src/environments/environment';
import {
  InvestigationFormsDiseaseGroup,
  InvestigationFormsReportData,
  InvestigationFormsReportFilter,
  InvestigationReportEndpoint,
} from './investigation-form-field.model';

interface ApiResponse<T> {
  statusCode: number;
  data: T;
  messages: string[];
}

@Injectable({ providedIn: 'root' })
export class InvestigationFormsReportService {
  private readonly baseUrl = environment.baseApiUrl + 'Reports/';

  constructor(private api: BaseAPIService) {}

  getDiseaseGroups(endpoint: InvestigationReportEndpoint = 'InvestigationForms'): Observable<ApiResponse<InvestigationFormsDiseaseGroup[]>> {
    return this.api.get(`${this.baseUrl}Get${endpoint}ReportDiseaseGroups`) as Observable<any>;
  }

  getReport(filter: InvestigationFormsReportFilter, endpoint: InvestigationReportEndpoint = 'InvestigationForms'): Observable<ApiResponse<InvestigationFormsReportData>> {
    return this.api.post(`${this.baseUrl}Get${endpoint}Report`, filter, false) as Observable<any>;
  }

  getExportData(filter: InvestigationFormsReportFilter, endpoint: InvestigationReportEndpoint = 'InvestigationForms'): Observable<ApiResponse<InvestigationFormsReportData>> {
    return this.api.post(`${this.baseUrl}Get${endpoint}ReportExportData`, filter, false) as Observable<any>;
  }
}
