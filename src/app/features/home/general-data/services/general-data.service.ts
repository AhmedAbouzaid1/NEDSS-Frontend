import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseAPIService } from 'src/app/core/services/BaseAPI.service';
import { UserMessageService } from 'src/app/core/services/user.message.service';
import { environment } from 'src/environments/environment';
import { TranslateService } from '@ngx-translate/core';
import { ActiveUserService } from 'src/app/core/services/active-user.service';
import { NationalityEnum } from '../models/nationality-enum';
import { PatientModel } from '../models/patient-model';
import { DepartmentEnum, isInternalLikeDepartment } from '../models/department-enum';
import { normalizeArabicNameChars } from 'src/app/core/shared/utilis/arabic-text';

@Injectable({
  providedIn: 'root',
})
export class GeneralDataService {
  private settingControllerURL: string =
    environment.baseApiUrl + 'SystemSettings/';
  private controllerURL: string = environment.baseApiUrl + 'Patient/';
  private sentinelControllerURL: string =
    environment.baseApiUrl + 'InvistigationForms/';

  constructor(
    private APIs: BaseAPIService,
    private userMsg: UserMessageService,
    private translate: TranslateService,
    private activeUSerService: ActiveUserService
  ) { }

  /**
   * Ensures camelCase fields exist when API returns PascalCase.
   * Mutates the payload in place.
   */
  normalizePatientApiPayload(d: any): any {
    if (d == null || typeof d !== 'object') {
      return d;
    }
    const alias = (target: any, camel: string, pascal: string) => {
      const cur = target[camel];
      if ((cur === null || cur === undefined) && target[pascal] != null) {
        target[camel] = target[pascal];
      }
    };
    const pairs: [string, string][] = [
      ['id', 'Id'],
      ['patientID', 'PatientID'],
      ['incidentGovernmentId', 'IncidentGovernmentId'],
      ['incidentHealthAdministrationId', 'IncidentHealthAdministrationId'],
      ['incidentSourceId', 'IncidentSourceId'],
      ['incidentBranchId', 'IncidentBranchId'],
      ['incidentAreaId', 'IncidentAreaId'],
      ['incidentDepartmentId', 'IncidentDepartmentId'],
      ['nationalityId', 'NationalityId'],
      ['homeGovernmentId', 'HomeGovernmentId'],
      ['homeHealthAdministrationId', 'HomeHealthAdministrationId'],
      ['homeCityId', 'HomeCityId'],
      ['homeHealthOfficeId', 'HomeHealthOfficeId'],
      ['homePrincipalityId', 'HomePrincipalityId'],
      ['livingAddress', 'LivingAddress'],
      ['relationShipDegreeId', 'RelationShipDegreeId'],
      ['genderId', 'GenderId'],
      ['age', 'Age'],
      ['ageTypeId', 'AgeTypeId'],
      ['birthDate', 'BirthDate'],
      ['caseDiscoveryDate', 'CaseDiscoveryDate'],
      ['caseDiscoveryTime', 'CaseDiscoveryTime'],
      ['hospitalEntryDate', 'HospitalEntryDate'],
      ['hospitalLeaveDate', 'HospitalLeaveDate'],
      ['infectionDate', 'InfectionDate'],
      ['incidentDate', 'IncidentDate'],
      ['clinicalSymptomIds', 'ClinicalSymptomIds'],
      ['patientDiseases', 'PatientDiseases'],
      ['finalDiagonisticsData', 'FinalDiagonisticsData'],
      ['finalDiagnosisOtherText', 'FinalDiagnosisOtherText'],
      ['finalDiagonisticsByTicket', 'FinalDiagonisticsByTicket'],
      ['feverSymptoms', 'FeverSymptoms'],
      ['chronicDiseasesIds', 'ChronicDiseasesIds'],
      ['finalResultId', 'FinalResultId'],
      ['transferGovernmentId', 'TransferGovernmentId'],
      ['transferHealthAdministrationId', 'TransferHealthAdministrationId'],
      ['transferIncidentSourceId', 'TransferIncidentSourceId'],
      ['specialLabSourceId', 'SpecialLabSourceId'],
      ['isSpecialLabLab', 'IsSpecialLabLab'],
      ['respiratoryDiagnosisTypes', 'RespiratoryDiagnosisTypes'],
      ['respiratoryChoiceAvailable', 'RespiratoryChoiceAvailable'],
      ['initialDiagnosisLocked', 'InitialDiagnosisLocked'],
    ];
    for (const [camel, pascal] of pairs) {
      alias(d, camel, pascal);
    }
    const coerceNumericIds = (target: any, keys: string[]) => {
      for (const k of keys) {
        const v = target[k];
        if (typeof v === 'string' && /^\s*\d+\s*$/.test(v)) {
          const n = parseInt(String(v).trim(), 10);
          if (Number.isFinite(n)) {
            target[k] = n;
          }
        }
      }
    };
    coerceNumericIds(d, [
      'id',
      'incidentGovernmentId',
      'incidentHealthAdministrationId',
      'incidentSourceId',
      'incidentBranchId',
      'incidentAreaId',
      'incidentDepartmentId',
      'nationalityId',
      'homeGovernmentId',
      'homeHealthAdministrationId',
      'homeCityId',
      'homeHealthOfficeId',
      'homePrincipalityId',
      'transferGovernmentId',
      'transferHealthAdministrationId',
      'transferIncidentSourceId',
      'specialLabSourceId',
    ]);
    if (d.feverSymptoms && typeof d.feverSymptoms === 'object') {
      const fs = d.feverSymptoms;
      alias(fs, 'id', 'Id');
      alias(fs, 'patientId', 'PatientId');
      alias(fs, 'feverDate', 'FeverDate');
      alias(fs, 'feverDuration', 'FeverDuration');
      alias(fs, 'feverMaxTemp', 'FeverMaxTemp');
      alias(fs, 'feverDurationType', 'FeverDurationType');
    }
    return d;
  }

  getPatientsDashboard(filter: any) {
    return this.APIs.get(this.controllerURL + 'GetPage', filter);
  }
  getTimePerctenage(filter: any) {
    return this.APIs.create(this.controllerURL + 'getTimePerctenage', filter);
  }
  getTimePerctenageByFilter(filter: any) {
    return this.APIs.create(
      this.controllerURL + 'getTimePerctenageByFilter',
      filter
    );
  }

  getReportedCasesByFilter(filter: any) {
    return this.APIs.create(
      this.controllerURL + 'getReportedCasesByFilter',
      filter
    );
  }

  getInvestigationPercentage() {
    return this.APIs.get(this.settingControllerURL + 'Get');
  }

  getNotInferringCasesByFilter(filter: any) {
    return this.APIs.create(
      this.controllerURL + 'getNotInferringCasesByFilter',
      filter
    );
  }

  saveInvestigationPercentage(value: number) {
    return this.APIs.update(this.settingControllerURL + 'Update', value);
  }
  getExamineCasesByFilter(filter: any) {
    return this.APIs.create(
      this.controllerURL + 'getExamineCasesByFilter',
      filter
    );
  }

  getUnCompletedInvCasesByFilter(filter: any) {
    return this.APIs.create(
      this.controllerURL + 'getUnCompletedInvCasesByFilter',
      filter
    );
  }
  getPageGeneralDataFullPercentage(filter: any) {
    return this.APIs.create(
      this.controllerURL + 'getFollowUpPercentage',
      filter
    );
  }
  getAllDashboard(patientFilter: any) {
    if (navigator.onLine) {
      return this.APIs.create(
        this.controllerURL + 'GetPageDashboard',
        patientFilter
      );
    } else {
      var patients = [];
      if (localStorage.getItem('Temp_DB.Patients') != undefined) {
        patients = patients.concat(
          JSON.parse(localStorage.getItem('Temp_DB.Patients'))
        );
      }
      var nationalites = JSON.parse(
        localStorage.getItem('getAllNationalitys')
      ).data;
      var government = JSON.parse(
        localStorage.getItem('getAllGovernments')
      ).data;
      var lst = [];
      patients[0].patient.totalCount = patients.length;
      for (let i = 0; i < patients.length; i++) {
        var patient = patients[i].patient;
        patient.fullName =
          patient.firstName +
          ' ' +
          patient.secondName +
          ' ' +
          patient.thirdName;

        if (localStorage.getItem('ls.currentLang') == 'ar') {
          patient.nationality = nationalites.filter(
            (a) => a.id == patient.nationalityId
          )[0]?.arabicName;
          patient.homeGovernmentName = government.filter(
            (a) => a.id == patient.homeGovernmentId
          )[0]?.arabicName;
        } else {
          patient.nationality = nationalites.filter(
            (a) => a.id == patient.nationalityId
          )[0]?.englishName;
          patient.homeGovernmentName = government.filter(
            (a) => a.id == patient.homeGovernmentId
          )[0]?.englishName;
        }
        lst.push(patient);
      }
      const data = new Observable((observer) => {
        observer.next({ data: lst });
        observer.complete();
      });
      return data;
    }
  }
  getPageCount(patientFilter: any) {
    return this.APIs.create(this.controllerURL + 'GetPage', {
      ...patientFilter,
      countOnly: true,
    });
  }

  getAll(patientFilter: any) {
    if (navigator.onLine) {
      return this.APIs.create(this.controllerURL + 'GetPage', patientFilter);
    } else {
      var patients = [];
      if (localStorage.getItem('Temp_DB.Patients') != undefined) {
        patients = patients.concat(
          JSON.parse(localStorage.getItem('Temp_DB.Patients'))
        );
      }
      var nationalites = JSON.parse(
        localStorage.getItem('getAllNationalitys')
      ).data;
      var government = JSON.parse(
        localStorage.getItem('getAllGovernments')
      ).data;
      var lst = [];
      patients[0].patient.totalCount = patients.length;
      for (let i = 0; i < patients.length; i++) {
        var patient = patients[i].patient;
        patient.fullName =
          patient.firstName +
          ' ' +
          patient.secondName +
          ' ' +
          patient.thirdName;

        if (localStorage.getItem('ls.currentLang') == 'ar') {
          patient.nationality = nationalites.filter(
            (a) => a.id == patient.nationalityId
          )[0]?.arabicName;
          patient.homeGovernmentName = government.filter(
            (a) => a.id == patient.homeGovernmentId
          )[0]?.arabicName;
        } else {
          patient.nationality = nationalites.filter(
            (a) => a.id == patient.nationalityId
          )[0]?.englishName;
          patient.homeGovernmentName = government.filter(
            (a) => a.id == patient.homeGovernmentId
          )[0]?.englishName;
        }
        lst.push(patient);
      }
      const data = new Observable((observer) => {
        observer.next({ data: lst });
        observer.complete();
      });
      return data;
    }
  }
  delete(id: number) {
    return this.APIs.delete(this.controllerURL + 'Delete?id=' + id);
  }
  deletemultiable(id: string) {
    return this.APIs.delete(this.controllerURL + 'DeleteByIds?ids=' + id);
  }
  getBy(id: number) {
    return this.APIs.get(this.controllerURL + 'GetById?id=' + id);
  }
  getPatientByIdForInvestigation(id: number) {
    return this.APIs.get(this.controllerURL + 'GetPatientByIdForInvestigation?id=' + id);
  }


  update(patient: any) {
    return this.APIs.update(this.controllerURL + 'Update', patient);
  }
  updateFromInvestigation(patient: any) {
    return this.APIs.update(this.controllerURL + 'UpdateFromInvestigation', patient);
  }
  updateInvestigation(patient: any) {
    return this.APIs.update(
      this.controllerURL + 'UpdateNotInvetigation',
      patient
    );
  }
  add(patient: any) {
    if (navigator.onLine) {
      return this.APIs.post(this.controllerURL + 'Add', patient);
    } else {
      var patients = [];
      if (localStorage.getItem('Temp_DB.Patients') != undefined) {
        patients = patients.concat(
          JSON.parse(localStorage.getItem('Temp_DB.Patients'))
        );
      }
      patients.push({
        patient: patient,
      });
      patient.id = patients.length * -1;
      localStorage.setItem('Temp_DB.Patients', JSON.stringify(patients));
      const data = new Observable((observer) => {
        observer.next({
          messages: null,
          statusCode: 200,
          data: patient,
        });
        observer.complete();
      });
      return data;
    }
  }
  getByNationalId(id: string) {
    return this.APIs.get(
      this.controllerURL + 'GetByNationalId?id=' + encodeURIComponent(String(id))
    );
  }
  getAllByNationalId(id: string) {
    if (navigator.onLine) {
      return this.APIs.get(
        this.controllerURL +
        'GetAllByNationalId?id=' +
        encodeURIComponent(String(id))
      );
    } else {
      const data = new Observable((observer) => {
        observer.next();
        observer.complete();
      });
      return data;
    }
  }
  getByPassportNo(id: string) {
    return this.APIs.get(
      this.controllerURL + 'GetByPassportNo?id=' + encodeURIComponent(String(id))
    );
  }
  getAllByPassportNo(id: string) {
    if (navigator.onLine) {
      return this.APIs.get(
        this.controllerURL +
        'GetAllByPassportNo?id=' +
        encodeURIComponent(String(id))
      );
    } else {
      const data = new Observable((observer) => {
        observer.next();
        observer.complete();
      });
      return data;
    }
  }
  addSentinel(sentinel: any) {
    if (navigator.onLine) {
      return this.APIs.post(
        this.sentinelControllerURL + 'AddSentinel',
        sentinel
      );
    } else {
      var patients = [];
      if (localStorage.getItem('Temp_DB.Patients') != undefined) {
        patients = patients.concat(
          JSON.parse(localStorage.getItem('Temp_DB.Patients'))
        );
        patients[patients.length - 1].sentinel = sentinel;
      }
      localStorage.setItem('Temp_DB.Patients', JSON.stringify(patients));
      const data = new Observable((observer) => {
        observer.next({
          messages: null,
          statusCode: 200,
          data: sentinel,
        });
        observer.complete();
      });
      return data;
    }
  }
  updateSentinel(sentinel: any) {
    return this.APIs.update(
      this.sentinelControllerURL + 'UpdateSentinel',
      sentinel
    );
  }
  getSentinelByPID(patientID: number) {
    return this.APIs.get(
      this.sentinelControllerURL + 'GetSentinelByPatientId?id=' + patientID
    );
  }
  getAllSentinels() {
    return this.APIs.get(this.sentinelControllerURL + 'GetAllSentinels');
  }
  private syncingOffline = false;

  syncData() {
    if (this.syncingOffline) {
      return;
    }
    const queue = this.readOfflineQueue();
    if (!queue.length) {
      return;
    }
    this.syncingOffline = true;
    this.sendNextOffline(0);
  }

  private readOfflineQueue(): any[] {
    try {
      const queue = JSON.parse(localStorage.getItem('Temp_DB.Patients'));
      return Array.isArray(queue) ? queue : [];
    } catch {
      return [];
    }
  }

  private writeOfflineQueue(queue: any[]) {
    localStorage.setItem('Temp_DB.Patients', JSON.stringify(queue));
  }

  private parkFailedOffline(item: any, err: any) {
    let failed: any[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem('Temp_DB.FailedPatients'));
      failed = Array.isArray(stored) ? stored : [];
    } catch {}
    failed.push({ ...item, failedAt: new Date().toISOString(), failureStatus: err?.status ?? err?.statusCode ?? null });
    localStorage.setItem('Temp_DB.FailedPatients', JSON.stringify(failed));
  }

  private sendNextOffline(sent: number) {
    const queue = this.readOfflineQueue();
    if (!queue.length) {
      this.syncingOffline = false;
      if (sent > 0) {
        this.userMsg.success(' تم اضافة كل المرضى  ');
      }
      return;
    }
    const item = queue[0];
    const finishItem = () => {
      const remaining = this.readOfflineQueue();
      remaining.splice(0, 1);
      this.writeOfflineQueue(remaining);
      this.userMsg.success('تم اضافة ' + (sent + 1) + ' مريض');
      this.sendNextOffline(sent + 1);
    };
    const park = (err: any) => {
      console.error(err);
      const remaining = this.readOfflineQueue();
      const [failed] = remaining.splice(0, 1);
      this.writeOfflineQueue(remaining);
      this.parkFailedOffline(failed ?? item, err);
      this.userMsg.error('تعذر إرسال مريض محفوظ دون اتصال، تم نقله إلى قائمة الفشل');
      this.sendNextOffline(sent);
    };
    const stop = (err: any) => {
      const status = err?.status ?? 0;
      if (status >= 400 && status < 500 && ![401, 403, 408, 429].includes(status)) {
        park(err);
        return;
      }
      console.error(err);
      this.syncingOffline = false;
    };
    const sendSentinel = () => {
      if (item.sentinel == null) {
        finishItem();
        return;
      }
      item.sentinel.patientID = item.savedPatientId;
      item.sentinel.id = null;
      this.APIs.post(this.sentinelControllerURL + 'AddSentinel', item.sentinel).subscribe({
        next: () => finishItem(),
        error: stop,
      });
    };

    if (item.savedPatientId) {
      sendSentinel();
      return;
    }
    item.patient.id = null;
    this.APIs.post(this.controllerURL + 'Add', item.patient).subscribe({
      next: (result: any) => {
        if (!result?.data?.id) {
          park(result);
          return;
        }
        item.savedPatientId = result.data.id;
        item.patient.id = item.savedPatientId;
        const current = this.readOfflineQueue();
        if (current.length) {
          current[0] = item;
          this.writeOfflineQueue(current);
        }
        sendSentinel();
      },
      error: stop,
    });
  }

  showValidationErrors: boolean = false;

  resetValidationState() {
    this.showValidationErrors = false;
    this.isIncidentGovernmentValid = true;
    this.isIncidentHealthAdministrationValid = true;
    this.isIncidentSourceValid = true;
    this.isIncidentDepartmentValid = true;
    this.isCaseDiscoveryDateValid = true;
    this.isCaseDiscoveryDateNotAfterCreatedValid = true;
    this.isNationalityValid = true;
    this.isCardIdValid = true;
    this.isPassportIdValid = true;
    this.isUniversityValid = true;
    this.isBranchValid = true;
    this.isAreaValid = true;
    this.isFirstNameValid = true;
    this.isSecondNameValid = true;
    this.isThirdNameValid = true;
    this.isFamilyNameValid = true;
    this.isPhoneNumber1Valid = true;
    this.isPhoneNumber2Valid = true;
    this.livingAddressValid = true;
    this.isGenderValid = true;
    this.isAgeTypeValid = true;
    this.isAgeValid = true;
    this.isBirthDateValid = true;
    this.isPassportValid = true;
    this.isNationalValid = true;
    this.isHomeGovernmentValid = true;
    this.isHomeHealthAdministrationValid = true;
    this.isHomeCityValid = true;
    this.isHomeHealthOfficeIdValid = true;
    this.isAdressValid = true;
    this.isWorkAddressValid = true;
    this.isFeverDurationValid = true;
    this.isFeverDateValid = true;
    this.isFeverMaxTemperatureValid = true;
    this.isFeverDurationTypeValid = true;
    this.isChronicDiseaseValid = true;
    this.isPatientHospitalNoValid = true;
    this.isDoctorNameValid = true;
    this.isPatientDiseasesValid = true;
    this.isSingleInitialDiagnosisValid = true;
    this.isInitialDiagnosisNotRepeatedValid = true;
    this.isInfectionDateValid = true;
    this.isInfectionDateNotAfterDiscoveryValid = true;
    this.isHospitalEntryDateValid = true;
    this.isCaseDiscoveryDateAfterBirthValid = true;
    this.isBirthDateOrderValid = true;
    this.isFeverDateAfterBirthValid = true;
    this.isInfectionDateAfterBirthValid = true;
    this.isInfectionDateNotAfterFeverValid = true;
    this.isHospitalEntryDateOrderValid = true;
    this.isHospitalLeaveDateOrderValid = true;
    this.isHasLabTestValid = true;
    this.isLabPlaceValid = true;
    this.lastInvalidFieldMessage = null;
  }

  // MARK IMP
  validateRequiredFields(patient) {
    var inc = this.validateIncidentInfo(patient) == -1;
    var dem = this.validateDemographicInfo(patient) == -1;
    var res = this.validateResidenceInfo(patient) == -1;
    var cli = true;
    var dia = this.validateDiagnostics(patient) == -1;

    if (!inc || !dem || !res || !cli || !dia) {
      return false;
    }
    return true;
  }
  validatespecialSymptoms(patient: PatientModel): boolean {
    let result = true;
    for (let index = 0; index < patient?.fields?.length; index++) {
      const element = patient?.fields?.[index];
      const answer = patient.patientDiseaseGroupQuestionAnswers?.find(
        (x) => x?.diseaseGroupQuestionId == element?.diseaseGroupQuestionId
      );
      if (
        element?.diseaseGroupQuestionIsRequired &&
        !answer?.answer &&
        !answer?.diseaseGroupQuestionAnswersIds?.length
      ) {
        result = false;
        break;
      }
    }
    return result;
  }

  //#region "Incidence Info"
  isIncidentGovernmentValid: boolean = true;
  isIncidentHealthAdministrationValid: boolean = true;
  isIncidentSourceValid: boolean = true;
  isIncidentDepartmentValid: boolean = true;
  isCaseDiscoveryDateValid: boolean = true;
  isCaseDiscoveryDateAfterBirthValid: boolean = true;
  isCaseDiscoveryDateNotAfterCreatedValid: boolean = true;
  isNationalityValid: boolean = true;
  isCardIdValid: boolean = true;
  isPassportIdValid: boolean = true;
  isUniversityValid: boolean = true;
  isBranchValid: boolean = true;
  isAreaValid: boolean = true;

  cardIdValidationMessage: string;

  validateIncidentInfo(patient): any {
    this.isIncidentGovernmentValid =
      this.checkIncidentGovernmentValid(patient.incidentGovernmentId) ||
      !this.activeUSerService.getAccessibleParts?.showGovernments;

    this.isIncidentHealthAdministrationValid =
      this.checkIncidentHealthAdministrationValid(
        patient.incidentHealthAdministrationId
      ) || !this.activeUSerService.getAccessibleParts?.showDepartments;

    this.isIncidentSourceValid =
      this.checkIncidentSourceValid(patient.incidentSourceId) ||
      !this.activeUSerService.getAccessibleParts?.showSources;

    this.isUniversityValid =
      this.validateField(patient.incidentBranchId) ||
      !this.activeUSerService.getAccessibleParts?.showUniversities;

    this.isBranchValid =
      this.validateField(patient.incidentBranchId) ||
      !this.activeUSerService.getAccessibleParts?.showBranches;

    this.isAreaValid =
      this.validateField(patient.incidentAreaId) ||
      !this.activeUSerService.getAccessibleParts?.enableAreas;

    this.isIncidentDepartmentValid = this.checkIncidentDepartmentValid(
      patient.incidentDepartmentId
    );
    this.isCaseDiscoveryDateValid = this.checkCaseDiscoveryDateValid(
      patient.caseDiscoveryDate
    );
    this.isCaseDiscoveryDateAfterBirthValid = this.isDateOnOrAfter(
      patient.caseDiscoveryDate,
      patient.birthDate
    );
    this.isCaseDiscoveryDateNotAfterCreatedValid = this.isDateOnOrAfter(
      this.caseCreatedDate(patient),
      patient.caseDiscoveryDate
    );
    this.isNationalityValid = this.checkNationalityValid(patient.nationalityId);
    this.isCardIdValid = this.checkCardIdValid(
      patient.incidentDepartmentId,
      patient.nationalityId,
      patient.nationalId
    );
    this.isPassportIdValid = this.checkPassportIdValid(
      patient.nationalityId,
      patient.passportNo,
      isInternalLikeDepartment(patient.incidentDepartmentId)
    );

    var validationResults = [
      this.isIncidentGovernmentValid,
      this.isIncidentHealthAdministrationValid,
      this.isIncidentSourceValid,
      this.isIncidentDepartmentValid,
      this.isCaseDiscoveryDateValid,
      this.isCaseDiscoveryDateAfterBirthValid,
      this.isCaseDiscoveryDateNotAfterCreatedValid,
      this.isNationalityValid,
      this.isCardIdValid,
      this.isPassportIdValid,
      this.isUniversityValid,
      this.isBranchValid,
      this.isAreaValid,
    ];

    return validationResults.findIndex((result) => result == false);

    // return validationResults.every(result => result);
  }

  checkIncidentGovernmentValid = (incidentGovernmentId) =>
    incidentGovernmentId !== null &&
    incidentGovernmentId !== undefined &&
    incidentGovernmentId != -1;
  checkIncidentHealthAdministrationValid = (incidentHealthAdministrationId) =>
    incidentHealthAdministrationId !== null &&
    incidentHealthAdministrationId !== undefined &&
    incidentHealthAdministrationId !== -1;
  checkIncidentSourceValid = (incidentSourceId) =>
    incidentSourceId !== null &&
    incidentSourceId !== undefined &&
    incidentSourceId !== -1;
  checkIncidentDepartmentValid = (incidentDepartmentId) =>
    incidentDepartmentId !== null &&
    incidentDepartmentId !== undefined &&
    incidentDepartmentId !== -1;
  checkCaseDiscoveryDateValid = (caseDiscoveryDate) =>
    caseDiscoveryDate !== null &&
    caseDiscoveryDate !== '' &&
    caseDiscoveryDate !== undefined &&
    caseDiscoveryDate !== -1;
  checkNationalityValid = (nationalityId) =>
    nationalityId !== null &&
    nationalityId !== undefined &&
    nationalityId !== -1;
  checkCardIdValid(incidentDepartmentId, nationalityId, nationalId) {
    if (nationalityId == NationalityEnum.Egyptian) {
      return this.validateNationalID(
        nationalId,
        isInternalLikeDepartment(incidentDepartmentId)
      );
    }
    return true;
  }
  checkPassportIdValid(nationalityId, passportNo, isRequired) {
    if (isRequired) {
      if (nationalityId != NationalityEnum.Egyptian && !passportNo) {
        return false;
      }
    }
    return true;
  }
  //#endregion "Incidence Info"

  //#region "Demographic Info"
  isFirstNameValid: boolean = true;
  isSecondNameValid: boolean = true;
  isThirdNameValid: boolean = true;
  isFamilyNameValid: boolean = true;
  isPhoneNumber1Valid: boolean = true;
  isPhoneNumber2Valid: boolean = true;
  livingAddressValid: boolean = true;
  isGenderValid: boolean = true;
  isAgeTypeValid: boolean = true;
  isAgeValid: boolean = true;
  isBirthDateValid: boolean = true;
  isBirthDateOrderValid: boolean = true;
  isPassportValid: boolean = true;
  isNationalValid: boolean = true;

  firstNameValidationMessage: string;
  secondNameValidationMessage: string;
  thirdNameValidationMessage: string;
  familyNameValidationMessage: string;
  phoneNo1ValidationMessage: string;
  phoneNo2ValidationMessage: string;
  birthDateValidationMessage: string;
  ageValidationMessage: string;

  prisonerJobCategoryIds: number[] = [];

  isPhoneRequiredFor(patient: any): boolean {
    return (
      isInternalLikeDepartment(patient?.incidentDepartmentId) &&
      !this.prisonerJobCategoryIds.includes(Number(patient?.patientJobCategoryId))
    );
  }

  validateDemographicInfo(patient): any {
    this.isFirstNameValid = this.checkFirstNameValid(patient.firstName, true);
    this.isSecondNameValid = this.checkSecondNameValid(
      patient.secondName,
      true
    );
    this.isThirdNameValid = this.checkThirdNameValid(patient.thirdName, true);
    this.isFamilyNameValid = this.checkFamilyNameValid(
      patient.familyName,
      false
    );
    const phoneRequired = this.isPhoneRequiredFor(patient);
    this.isPhoneNumber1Valid = this.validatePhoneNumber1(
      patient.phoneNo1,
      phoneRequired,
      this.phoneMode(patient.isPhoneNo1International ?? this.isInternationalPhoneFormat(patient.phoneNo1))
    );
    this.isPhoneNumber2Valid = this.validatePhoneNumber2(
      patient.phoneNo2,
      false,
      this.phoneMode(patient.isPhoneNo2International ?? this.isInternationalPhoneFormat(patient.phoneNo2))
    );
    this.livingAddressValid = this.validatePhoneNumber1(
      patient.livingAddress,
      false
    );
    this.isGenderValid = this.checkGenderValid(patient.genderId);
    this.isAgeTypeValid = this.checkAgeTypeValid(patient.ageTypeId);
    this.isAgeValid = this.validateAge(patient.age, true);
    this.isBirthDateValid = this.validateBirthDate(patient.birthDate, false);
    this.isBirthDateOrderValid = this.checkBirthDateOrder(patient);
    this.isPassportValid = this.validateField(patient.passportNo);
    this.isNationalValid = this.validateField(patient.nationalId);
    let validationResults = [
      this.isBirthDateOrderValid,
      this.isFirstNameValid,
      this.isSecondNameValid,
      this.isThirdNameValid,
      this.isFamilyNameValid,
      this.isPhoneNumber1Valid,
      this.isPhoneNumber2Valid,
      //this.livingAddressValid,
      this.isGenderValid,
      this.isAgeValid,
      this.isAgeTypeValid,
      this.isPassportValid ||
      this.isNationalValid ||
      !isInternalLikeDepartment(patient.incidentDepartmentId),
    ];

    return validationResults.findIndex((result) => result == false);
    // return validationResults.every(result => result);
  }

  checkFirstNameValid = (firstName, isRequired) =>
    this.validateFirstName(firstName, isRequired);
  checkSecondNameValid = (secondName, isRequired) =>
    this.validateSecondName(secondName, isRequired);
  checkThirdNameValid = (thirdName, isRequired) =>
    this.validateThirdName(thirdName, isRequired);
  checkFamilyNameValid = (familyName, isRequired) =>
    !familyName || this.validateFamilyName(familyName, isRequired);
  checkGenderValid = (genderId) => this.validateField(genderId);
  checkAgeTypeValid = (ageTypeId) => this.validateField(ageTypeId);
  validateAge(age: number, isRequired: boolean = false): boolean {
    if (isRequired && !this.validateEmptyField(age)) {
      this.ageValidationMessage = 'NEDSS.COMMON.FILEDREQUIRED';
      return false;
    }
    if (this.validateEmptyField(age)) {
      if (age < 1 || age > 150) {
        this.ageValidationMessage = 'NEDSS.COMMON.AGE_VALIDATION';
        return false;
      }

      return true;
    }
    return true;
  }
  //#endregion "Demographic Info"

  //#region "Residence Info"
  isHomeGovernmentValid: boolean = true;
  isHomeHealthAdministrationValid: boolean = true;
  isHomeCityValid: boolean = true;
  isHomeHealthOfficeIdValid: boolean = true;
  isAdressValid: boolean = true;
  isWorkAddressValid: boolean = true;

  addressValidationMessage: string;
  notesValidationMessage: string;

  validateResidenceInfo(patient): any {
    this.isHomeGovernmentValid = this.validateField(patient.homeGovernmentId);
    this.isHomeHealthAdministrationValid = this.validateField(
      patient.homeHealthAdministrationId
    );
    this.isHomeCityValid = true;
    this.isHomeHealthOfficeIdValid = this.validateField(
      patient.homeHealthOfficeId
    );
    this.isAdressValid = this.validateAddress(patient.livingAddress, true);

    var validationResults = [
      this.isHomeGovernmentValid,
      this.isHomeHealthAdministrationValid,
      this.isHomeCityValid,
      this.isHomeHealthOfficeIdValid,
      this.isAdressValid,
    ];

    return validationResults.findIndex((result) => result == false);

    // return validationResults.every(result => result);
  }

  validateAddress(address, isRequired): boolean {
    if (isRequired && !this.validateEmptyField(address)) {
      this.addressValidationMessage = 'NEDSS.COMMON.FILEDREQUIRED';
      return false;
    }

    if (address != undefined) {
      var pattern = '^(?![0-9]+$).{5,100}$';
      var reg = new RegExp(pattern);
      var isValid = reg.test(address);
      if (!isValid) {
        this.addressValidationMessage =
          'NEDSS.LAB_VIEW.ADD_PATIENT.INVALID_Address';
        return false;
      }
    }
    return true;
  }

  validateWorkAddress(value): boolean {
    if (value == null || String(value).trim() === '') return true;
    return new RegExp('^(?![0-9]+$).{5,100}$').test(value);
  }

  validateNotes(notes, isRequired): boolean {
    if (isRequired && !this.validateEmptyField(notes)) {
      this.notesValidationMessage = 'NEDSS.COMMON.FILEDREQUIRED';
      return false;
    }

    if (notes != undefined) {
      var pattern = '^(?![0-9]+$).{3,100}$';
      var reg = new RegExp(pattern);
      var isValid = reg.test(notes);
      if (!isValid) {
        this.notesValidationMessage =
          'NEDSS.LAB_VIEW.ADD_PATIENT.INVALID_Notes';
        return false;
      }
    }
    return true;
  }
  //#endregion "Residence Info"

  //#region "Clinical Symptoms"
  isFeverDurationValid: boolean = true;
  isFeverDateValid: boolean = true;
  isFeverDateAfterBirthValid: boolean = true;
  isFeverMaxTemperatureValid: boolean = true;
  isGeneralSymptomsValid: boolean = true;
  isGASTROLINTESTINALSympotomsValid: boolean = true;
  isNervousSystemSymptomValid: boolean = true;
  isRespiratorySystemSymptomValid: boolean = true;
  isFeverDurationTypeValid: boolean = true;
  isChronicDiseaseValid: boolean = true;

  validateClinicalSymptoms(patient): any {
    if (
      patient.feverSymptoms != undefined &&
      patient.feverSymptoms != null
    ) {
      this.isFeverDurationValid = this.isNumberPositiveAndLessThanMax(
        patient.feverSymptoms.feverDuration,
        3
      );
      this.isFeverMaxTemperatureValid =
        this.validateFeverMaxTemperature(
          patient.feverSymptoms.feverMaxTemp
        );
      this.isFeverDateValid = this.checkFeverDateNotAfterDiscovery(
        patient.feverSymptoms.feverDate,
        patient.caseDiscoveryDate
      );
      this.isFeverDateAfterBirthValid = this.isDateOnOrAfter(
        patient.feverSymptoms.feverDate,
        patient.birthDate
      );
      this.isChronicDiseaseValid = this.validateChronicDisease(
        patient.chronicDiseasesIds,
        patient.anotherChronicDisease,
        patient.haveChronicDisease
      );

      patient.feverSymptoms.feverDurationType = 3;
      this.isFeverDurationTypeValid = true;

      this.isGeneralSymptomsValid = true;
      this.isGASTROLINTESTINALSympotomsValid = true;
      this.isNervousSystemSymptomValid = true;
      this.isRespiratorySystemSymptomValid = true;

      var validationResults = [
        this.isFeverDurationValid,
        this.isFeverDateValid,
        this.isFeverDateAfterBirthValid,
        this.isFeverMaxTemperatureValid,
        this.isGeneralSymptomsValid,
        this.isGASTROLINTESTINALSympotomsValid,
        this.isNervousSystemSymptomValid,
        this.isRespiratorySystemSymptomValid,
        this.isFeverDurationTypeValid,
        this.isChronicDiseaseValid,
      ];
      return validationResults.findIndex((result) => result == false);
      // return validationResults.every(result => result);
    }
    return -1;
  }

  isNumberPositiveAndLessThanMax(num: number, maxDigits: number): boolean {
    if (this.validateEmptyField(num)) {
      let pattern = `^[0-9]{1,${maxDigits}}$`;
      let regex = new RegExp(pattern);
      let isValid = regex.test(num.toString());
      return isValid && num >= 0;
    }
    return true;
  }

  isValidFax(fax: number): boolean {
    if (this.validateEmptyField(fax)) {
      let pattern = /^\+\d{1,3} \(\d{1,3}\) \d{1,10}$/;
      let isValid = pattern.test(fax.toString());
      return isValid;
    }
    return true;
  }

  validateFeverMaxTemperature(temperature: number): boolean {
    if (this.validateEmptyField(temperature)) {
      return !isNaN(temperature) && temperature >= 35 && temperature <= 43;
    }
    return true;
  }
  validateChronicDisease(
    ChronicDisease: any[],
    anotherChronicDisease,
    haveChronicDisease
  ): boolean {
    if (
      !ChronicDisease?.length &&
      !anotherChronicDisease &&
      haveChronicDisease
    ) {
      return false;
    }
    return true;
  }
  //#endregion "Clinical Symptoms"

  //#region "Diagnostic Info"
  isPatientHospitalNoValid: boolean = true;
  isDoctorNameValid: boolean = true;
  isPatientDiseasesValid: boolean = true;
  isSingleInitialDiagnosisValid: boolean = true;
  isInitialDiagnosisNotRepeatedValid: boolean = true;
  excludedInitialDiagnosisIds: number[] = [];
  isInfectionDateValid: boolean = true;
  isInfectionDateNotAfterDiscoveryValid: boolean = true;
  isHospitalEntryDateValid: boolean = true;
  isInfectionDateAfterBirthValid: boolean = true;
  isInfectionDateNotAfterFeverValid: boolean = true;
  isHospitalEntryDateOrderValid: boolean = true;
  isHospitalLeaveDateOrderValid: boolean = true;
  isHospitalLabSelectionValid: boolean = true;
  isOtherHospitalLabNameValid: boolean = true;
  isSpecialLabNameValid: boolean = true;
  isHasLabTestValid: boolean = true;
  isLabPlaceValid: boolean = true;

  doctorNameValidationMessage: string;

  hasAnyLabPlace(patient: any): boolean {
    return !!(
      patient?.isCentralLabLab ||
      patient?.isHospitalLab ||
      patient?.isGovernmentLab ||
      patient?.isMalariaLab ||
      patient?.isSpecialLabLab
    );
  }

  initHasLabTest(patient: any): void {
    if (!patient || patient.hasLabTest === true || patient.hasLabTest === false) return;
    const isExisting = patient.id != null && String(patient.id).trim() !== '';
    if (this.hasAnyLabPlace(patient)) patient.hasLabTest = true;
    else patient.hasLabTest = isExisting ? false : null;
  }

  initialDiagnosisIdsOf(patient: any): number[] {
    const ids = (patient?.patientDiseases ?? [])
      .filter((d: any) => d?.diseaseGroupId != null)
      .map((d: any) => Number(d.diseaseGroupId));
    return Array.from(new Set<number>(ids));
  }

  validateDiagnostics(patient): any {
    this.isPatientHospitalNoValid = this.validatePatientHospitalNo(
      patient.patientHospitalNo
    );
    this.isDoctorNameValid =
      !isInternalLikeDepartment(patient.incidentDepartmentId) ||
      this.validateDoctorName(patient.doctorName, false);
    this.isPatientDiseasesValid =
      this.validateField(patient.patientDiseases) &&
      patient.patientDiseases.length > 0;
    const initialDiagnosisIds = this.initialDiagnosisIdsOf(patient);
    this.isSingleInitialDiagnosisValid = initialDiagnosisIds.length <= 1;
    this.isInitialDiagnosisNotRepeatedValid = !initialDiagnosisIds.some((id) =>
      this.excludedInitialDiagnosisIds.includes(id)
    );
    this.isInfectionDateValid =
      this.validateField(patient.infectionDate) ||
      !isInternalLikeDepartment(patient.incidentDepartmentId);
    this.isInfectionDateNotAfterDiscoveryValid = this.checkFeverDateNotAfterDiscovery(
      patient.infectionDate,
      patient.caseDiscoveryDate
    );
    this.isHospitalEntryDateValid =
      this.validateField(patient.hospitalEntryDate) ||
      !isInternalLikeDepartment(patient.incidentDepartmentId);
    this.isInfectionDateAfterBirthValid = this.isDateOnOrAfter(
      patient.infectionDate,
      patient.birthDate
    );
    this.isInfectionDateNotAfterFeverValid = this.isDateOnOrAfter(
      patient.feverSymptoms?.feverDate,
      patient.infectionDate
    );
    const isInternal = isInternalLikeDepartment(patient.incidentDepartmentId);
    this.isHospitalEntryDateOrderValid =
      !isInternal ||
      (this.isDateOnOrAfter(patient.hospitalEntryDate, patient.birthDate) &&
        this.isDateOnOrAfter(patient.hospitalEntryDate, patient.infectionDate) &&
        this.isDateOnOrAfter(new Date(), patient.hospitalEntryDate));
    this.isHospitalLeaveDateOrderValid =
      !isInternal ||
      (this.isDateOnOrAfter(patient.hospitalLeaveDate, patient.birthDate) &&
        this.isDateOnOrAfter(patient.hospitalLeaveDate, patient.hospitalEntryDate) &&
        this.isDateOnOrAfter(new Date(), patient.hospitalLeaveDate));
    this.isHospitalLabSelectionValid =
      !patient.isHospitalLab || this.validateField(patient.hospitalLabSelection);
    this.isOtherHospitalLabNameValid =
      !patient.isHospitalLab ||
      patient.hospitalLabSelection !== 2 ||
      this.validateEmptyField(patient.otherHospitalLabName);
    this.isSpecialLabNameValid =
      !patient.isSpecialLabLab ||
      this.validateEmptyField(patient.specialLabName);
    this.initHasLabTest(patient);
    this.isHasLabTestValid =
      patient.hasLabTest === true || patient.hasLabTest === false;
    this.isLabPlaceValid =
      patient.hasLabTest !== true || this.hasAnyLabPlace(patient);

    var validationResults = [
      this.isPatientHospitalNoValid,
      this.isDoctorNameValid,
      this.isPatientDiseasesValid,
      this.isSingleInitialDiagnosisValid,
      this.isInitialDiagnosisNotRepeatedValid,
      this.isInfectionDateValid,
      this.isInfectionDateNotAfterDiscoveryValid,
      this.isInfectionDateAfterBirthValid,
      this.isInfectionDateNotAfterFeverValid,
      this.isHospitalEntryDateValid,
      this.isHospitalEntryDateOrderValid,
      this.isHospitalLeaveDateOrderValid,
      this.isHospitalLabSelectionValid,
      this.isOtherHospitalLabNameValid,
      this.isSpecialLabNameValid,
      this.isHasLabTestValid,
      this.isLabPlaceValid,
    ];
    return validationResults.findIndex((result) => result == false);
    // return validationResults.every(result => result);
  }

  validatePatientHospitalNo(patientNumber: string): boolean {
    if (this.validateEmptyField(patientNumber)) {
      let pattern = /^[1-9]\d*$/;
      return pattern.test(patientNumber);
    }
    return true;
  }

  validateDoctorName(name: string, isRequired: boolean): boolean {
    this.doctorNameValidationMessage = this.validateNameForDoctor(name, isRequired);
    return this.doctorNameValidationMessage === '';
  }
  //#endregion "Diagnostic Info"

  //#region "Common Validations"
  validateField(field) {
    return (
      field !== 'null' && field !== null && field !== -1 && field !== undefined && field !== ''
    );
  }

  validateArr(field) {
    return field?.length;
  }

  validateEmptyField(field) {
    return this.validateField(field) && field.toString().trim() !== '';
  }

  validateNationalID(nationalId, isRequired = true) {
    if (isRequired && !this.validateEmptyField(nationalId)) {
      this.cardIdValidationMessage = 'NEDSS.COMMON.FILEDREQUIRED';
      return false;
    } else if (
      nationalId?.toString().length > 0 &&
      nationalId?.toString().length < 14
    ) {
      this.cardIdValidationMessage =
        'NEDSS.LAB_VIEW.ADD_PATIENT.NATIONAL_ID_NOT_14';
      return false;
    } else if (
      nationalId?.toString().length > 0 &&
      !this.validateEgyptNational(nationalId?.toString())
    ) {
      this.cardIdValidationMessage =
        'NEDSS.LAB_VIEW.ADD_PATIENT.Invalid_NATIONAL';
      return false;
    }
    return true;
  }

  validateEgyptNational(value) {
    if (value != undefined) {
      let national = value.toString();

      // national id
      let yearAll = 19;
      if (national.slice(0, 1) == '3') yearAll = 20;
      let dateStr =
        yearAll +
        national.slice(1, 3) +
        '-' +
        national.slice(3, 5) +
        '-' +
        national.slice(5, 7);
      var validDate = new Date(dateStr);
      return validDate.toString() != 'Invalid Date' && validDate <= new Date();
    }
    return true;
  }

  pad(num, size) {
    let s = num + '';

    while (s.length < size) s = '0' + s;
    return s;
  }

  getGender(value: any): number {
    let bational = value.toString();
    let number = bational.slice(-2, -1);
    var genderId = null;
    //  gender
    if (number % 2 == 0) genderId = 2;
    else genderId = 1;
    // national id
    return genderId;
  }

  getBirthDate(value: any) {
    let bational = value.toString();
    let number = bational.slice(-2, -1);
    // national id
    var birthDate: string = '';
    let yearAll = 19;
    if (bational.slice(0, 1) == '3') yearAll = 20;
    let dateStr =
      yearAll +
      bational.slice(1, 3) +
      '-' +
      bational.slice(3, 5) +
      '-' +
      this.pad(Number(bational.slice(5, 7)), 2);
    birthDate = dateStr;

    return birthDate;
  }

  getAge(value: any): number {
    let bational = value.toString();

    var age = null;
    var birthDate: string = '';
    let yearAll = 19;
    if (bational.slice(0, 1) == '3') yearAll = 20;
    let dateStr =
      yearAll +
      bational.slice(1, 3) +
      '-' +
      bational.slice(3, 5) +
      '-' +
      this.pad(Number(bational.slice(5, 7)), 2);
    birthDate = dateStr;
    let timeDiff = Math.abs(Date.now() - new Date(dateStr).getTime());
    var days = timeDiff / (1000 * 3600 * 24);
    var monthes = timeDiff / (1000 * 3600 * 24) / 30;
    var years = timeDiff / (1000 * 3600 * 24) / 365.25;
    if (years >= 1) {
      age = Math.floor(years);
    } else if (monthes >= 1) {
      age = Math.floor(monthes);
    } else {
      age = Math.floor(days);
    }
    return age;
  }

  getAgeTypeId(value: any): number {
    let bational = value.toString();

    var ageTypeId = null;
    var birthDate: string = '';
    let yearAll = 19;
    if (bational.slice(0, 1) == '3') yearAll = 20;
    let dateStr =
      yearAll +
      bational.slice(1, 3) +
      '-' +
      bational.slice(3, 5) +
      '-' +
      this.pad(Number(bational.slice(5, 7)), 2);
    birthDate = dateStr;
    let timeDiff = Math.abs(Date.now() - new Date(dateStr).getTime());
    var days = timeDiff / (1000 * 3600 * 24);
    var monthes = timeDiff / (1000 * 3600 * 24) / 30;
    var years = timeDiff / (1000 * 3600 * 24) / 365.25;
    if (years >= 1) {
      ageTypeId = 3;
    } else if (monthes >= 1) {
      ageTypeId = 2;
    } else {
      ageTypeId = 1;
    }
    return ageTypeId;
  }
  onDigitsKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') return;
    if (!/^\d$/.test(event.key)) {
      event.preventDefault();
    }
  }

  parsePatientId(value: any): number | null {
    const id = Number(String(value ?? '').trim());
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  onIdentityCardKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Backspace') return;
    if (!/^[0-9٠-٩۰-۹]$/.test(event.key)) {
      event.preventDefault();
      return;
    }
    const input = event.target as HTMLInputElement;
    const selected = Math.abs((input.selectionEnd ?? 0) - (input.selectionStart ?? 0));
    if (input.value.length - selected >= 14) {
      event.preventDefault();
    }
  }

  normalizeNationalIdDigits(value: unknown): string {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
      .replace(/\D/g, '')
      .slice(0, 14);
  }

  validatePhoneNumber1(phoneNo, isRequired, mode: 'international' | 'local' | null = null) {
    this.phoneNo1ValidationMessage = this.validatePhoneNumber(
      phoneNo,
      isRequired,
      mode
    );
    return this.phoneNo1ValidationMessage === '';
  }

  validatePhoneNumber2(phoneNo, isRequired, mode: 'international' | 'local' | null = null) {
    this.phoneNo2ValidationMessage = this.validatePhoneNumber(
      phoneNo,
      isRequired,
      mode
    );
    return this.phoneNo2ValidationMessage === '';
  }

  isInternationalPhoneFormat(phoneNo: any): boolean {
    const value = phoneNo?.toString().trim();
    return !!value && /^(\+|00)/.test(value) && !/^(\+20|0020)/.test(value);
  }

  validateInternationalPhoneNumber(phoneNo: string): string {
    const value = phoneNo.toString().trim();
    if (/^(\+20|0020)/.test(value)) {
      return 'رقم مصري: قم بإلغاء اختيار "رقم دولي" وأدخله كرقم محلي';
    }
    if (!/^(\+|00)[1-9]\d{6,14}$/.test(value)) {
      return 'رقم دولي غير صحيح: يبدأ بـ + أو 00 ثم كود الدولة والرقم (8 إلى 15 رقم)';
    }
    return '';
  }

  phoneMode(isInternational: boolean): 'international' | 'local' {
    return isInternational ? 'international' : 'local';
  }

  toLocalPhoneNumber(phoneNo: any): string {
    const value = phoneNo?.toString().trim() ?? '';
    const match = value.match(/^(?:\+2|002)(01\d{9})$/);
    return match ? match[1] : value;
  }

  validateLocalPhoneNumber(phoneNo: string): string {
    const value = phoneNo.toString().trim();
    if (!/^\d{11}$/.test(value)) {
      return 'NEDSS.LAB_VIEW.ADD_PATIENT.PHONE_NO_NOT_11';
    }
    if (!/^01[0125]\d{8}$/.test(value)) {
      return 'NEDSS.COMMON.INVALID_PHONE_FORMAT';
    }
    return '';
  }

  validatePhoneNumber(phoneNo: string, isRequired: boolean, mode: 'international' | 'local' | null = null): string {
    if (!this.validateEmptyField(phoneNo)) {
      if (isRequired) {
        return 'NEDSS.COMMON.FILEDREQUIRED';
      }
      return '';
    }

    if (mode === 'international') {
      return this.validateInternationalPhoneNumber(phoneNo);
    }
    if (mode === 'local') {
      return this.validateLocalPhoneNumber(phoneNo);
    }

    let phonePattern = /^(\+201|01|00201)[0-2,5]{1}[0-9]{8}/;
    if (!phonePattern.test(phoneNo)) {
      if (phoneNo.trim().replace(/^(\+2|002)/, '').length < 11) {
        return 'NEDSS.LAB_VIEW.ADD_PATIENT.PHONE_NO_NOT_11';
      }

      return 'NEDSS.COMMON.INVALID_PHONE_FORMAT';
    }

    return '';
  }

  onPhoneNumberKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') return;
    let inputKey = event.key;
    if (
      inputKey !== '+' &&
      inputKey !== 'Backspace' &&
      isNaN(Number(inputKey))
    ) {
      event.preventDefault();
    }

    let trimmedPhoneNumber = (event.target as HTMLInputElement).value
      .trim()
      .replace(/^(\+2|002)/, '');
    if (trimmedPhoneNumber.length >= 11) {
      event.preventDefault();
    }
  }

  onLocalPhoneKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') return;
    const input = event.target as HTMLInputElement;
    if (!/^\d$/.test(event.key)) {
      event.preventDefault();
      return;
    }
    const selected = (input.selectionEnd ?? 0) - (input.selectionStart ?? 0);
    if (input.value.length - selected >= 11) {
      event.preventDefault();
    }
  }

  onInternationalPhoneKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') return;
    const input = event.target as HTMLInputElement;
    const inputKey = event.key;
    const atStart = input.selectionStart === 0 && !input.value.includes('+');
    if (inputKey === '+' ? !atStart : isNaN(Number(inputKey)) || inputKey === ' ') {
      event.preventDefault();
      return;
    }
    const selected = (input.selectionEnd ?? 0) - (input.selectionStart ?? 0);
    if (input.value.length - selected >= 17) {
      event.preventDefault();
    }
  }

  validateFirstName(name: string, isRequired: boolean, forSearch: boolean = false): boolean {
    this.firstNameValidationMessage = this.validateFirstNamePattern(name, isRequired, forSearch);
    return this.firstNameValidationMessage === '';
  }

  validateSearchFullName(name: string, isRequired: boolean): boolean {
    if (!this.validateEmptyField(name)) {
      return !isRequired;
    }
    return this.isValidSearchName(name, 3);
  }

  isValidSearchName(name: string, minChars: number = 2): boolean {
    const value = (name ?? '').trim();
    return (
      value.length <= 60 &&
      /^[A-Za-z0-9؀-ۿ \-]+$/.test(value) &&
      value.replace(/\s/g, '').length >= minChars
    );
  }

  onSearchNameKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') return;
    if (!/^[A-Za-z0-9؀-ۿ \-]$/.test(event.key)) {
      event.preventDefault();
      return;
    }
    const input = event.target as HTMLInputElement;
    if (event.key === ' ' && (input.selectionStart === 0 || !input.value)) {
      event.preventDefault();
    }
  }
  validateBirthDate(birthDate: string, isRequired: boolean): boolean {
    this.birthDateValidationMessage = this.validBirthDate(
      birthDate,
      isRequired
    );
    return this.birthDateValidationMessage === '';
  }

  validateSecondName(name: string, isRequired: boolean, forSearch: boolean = false): boolean {
    this.secondNameValidationMessage = this.validateFirstNamePattern(name, isRequired, forSearch);
    return this.secondNameValidationMessage === '';
  }

  validateThirdName(name: string, isRequired: boolean, forSearch: boolean = false): boolean {
    this.thirdNameValidationMessage = this.validateFirstNamePattern(name, isRequired, forSearch);
    return this.thirdNameValidationMessage === '';
  }

  validateFamilyName(name: string, isRequired: boolean, forSearch: boolean = false): boolean {
    this.familyNameValidationMessage = this.validateTwoCharsPattern(name, forSearch);
    return this.familyNameValidationMessage === '';
  }

  validateNameForDoctor(name: string, isRequired: boolean): string {
    if (!this.validateEmptyField(name)) {
      if (isRequired) {
        return 'NEDSS.COMMON.FILEDREQUIRED';
      }
      return '';
    }

    let namePattern = /^[A-Za-z\u0600-\u06FF ]{3,30}$/;
    if (!namePattern.test(name)) {
      return this.translate.instant('NEDSS.COMMON.INVALID_NAME_CHARACTERS', {
        maxLength: 30,
      });
    }

    return '';
  }

  validateName(name: string, isRequired: boolean): string {
    if (!this.validateEmptyField(name)) {
      if (isRequired) {
        return 'NEDSS.COMMON.FILEDREQUIRED';
      }
      return '';
    }

    let namePattern = /^[A-Za-z\u0600-\u06FF ]{3,15}$/;
    if (!namePattern.test(name)) {
      return this.translate.instant('NEDSS.COMMON.INVALID_NAME_CHARACTERS', {
        maxLength: 15,
      });
    }

    return '';
  }

  validateFirstNamePattern(name: string, isRequired: boolean, forSearch: boolean = false): string {
    if (!this.validateEmptyField(name)) {
      if (isRequired) {
        return 'NEDSS.COMMON.FILEDREQUIRED';
      }
      return '';
    }


    return this.validateTwoCharsPattern(name, forSearch);

  }
  validateTwoCharsPattern(name: string, forSearch: boolean = false) {
    let namePattern = /^[A-Za-z؀-ۿ ]{2,15}$/;
    if (name) {
      const valid = forSearch
        ? this.isValidSearchName(name)
        : namePattern.test(name) && name.split('')?.filter(x => x != ' ')?.length >= 2;
      if (!valid) {
        return this.translate.instant('NEDSS.COMMON.INVALID_NAME_CHARACTERS_TWO', {
          maxLength: forSearch ? 60 : 15,
        });
      }
    }
    return '';
  }

  validBirthDate(birthDate: string, isRequired: boolean): string {
    if (!this.validateEmptyField(birthDate)) {
      if (isRequired) {
        return 'NEDSS.COMMON.FILEDREQUIRED';
      }
      if (birthDate != null) {
        var validDate = new Date(birthDate);
        if (validDate.toString() != 'Invalid Date' && validDate <= new Date()) {
          return 'NEDSS.COMMON.DateNotValid';
        }
      }
      return '';
    }
    return '';
  }

  onNameKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') return;
    let inputKey = event.key;
    let namePattern = /^[A-Za-z\u0600-\u06FF ]$/;
    if (!namePattern.test(inputKey)) {
      event.preventDefault();
      return;
    }
    const input = event.target as HTMLInputElement;
    if (inputKey === ' ' && (input.selectionStart === 0 || !input.value)) {
      event.preventDefault();
    }
  }

  normalizeNameInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    value = normalizeArabicNameChars(value);
    value = value.replace(/^\s+/, '');
    if (value !== input.value) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  }
  //#endregion "Common Validations"

  getIncidentInfoInvalidFieldLabel(patient: any): string | null {
    return this.pickInvalidField([
      [this.isIncidentGovernmentValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.GOVERBMENT'],
      [this.isIncidentHealthAdministrationValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.HEALTHADMIN'],
      [this.isUniversityValid, 'NEDSS.HOME.CONTROL_PANEL.CODES.LOOKUP_THE_UNIVERSITY'],
      [this.isBranchValid, 'NEDSS.HOME.CONTROL_PANEL.CODES.LOOKUP_THE_BRANCH'],
      [this.isAreaValid, 'NEDSS.HOME.CONTROL_PANEL.CODES.LOOKUP_THE_AREA'],
      [this.isIncidentSourceValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.INCIDENT_SOURCE'],
      [this.isIncidentDepartmentValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.DEPARTMENT'],
      [this.isCaseDiscoveryDateValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.DATE_DISCOVER_STATUS'],
      [this.isCaseDiscoveryDateAfterBirthValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.DATE_DISCOVER_STATUS',
        this.beforeBirthMessage('تاريخ اكتشاف الحالة', patient)],
      [this.isCaseDiscoveryDateNotAfterCreatedValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.DATE_DISCOVER_STATUS',
        `تاريخ اكتشاف الحالة لا يمكن أن يكون بعد تاريخ تسجيل الحالة (${this.formatDateLabel(this.caseCreatedDate(patient))})`],
      [this.isNationalityValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.NATIONATILY'],
      [this.isCardIdValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.NATIONAL_ID'],
      [this.isPassportIdValid, 'NEDSS.HOME.GENERAL_DATA_COMPLETION.PASSPOR_NO'],
    ]);
  }

  getDemographicInfoInvalidFieldLabel(patient: any): string | null {
    this.lastInvalidFieldMessage = null;
    const items: Array<[boolean, string, string?]> = [
      [this.isFirstNameValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.FIRST_NAME'],
      [this.isSecondNameValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.SECOND_NAME'],
      [this.isThirdNameValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.THIRD_NAME'],
      [this.isFamilyNameValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.FAMILY_NAME'],
      [this.isPhoneNumber1Valid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.PHONENO1',
        this.phoneNo1ValidationMessage && this.phoneNo1ValidationMessage !== 'NEDSS.COMMON.FILEDREQUIRED'
          ? this.translate.instant(this.phoneNo1ValidationMessage)
          : undefined],
      [this.isPhoneNumber2Valid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.PHONENO2',
        this.phoneNo2ValidationMessage ? this.translate.instant(this.phoneNo2ValidationMessage) : undefined],
      [this.isGenderValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.GENDER'],
      [this.isAgeValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.AGE'],
      [this.isAgeTypeValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.AGETYPE'],
      [this.isBirthDateOrderValid, 'NEDSS.HOME.GENERAL_DATA_DEMOGRAPHICINFO.BIRTHDATE',
        `تاريخ الميلاد لا يمكن أن يكون بعد تاريخ اكتشاف الحالة أو تواريخ الأعراض ودخول المستشفى (${this.formatDateLabel(this.birthDateUpperBound(patient))})`],
    ];
    const failed = this.pickInvalidField(items);
    if (failed) return failed;

    // National ID / Passport requirement is OR-coupled when department is Internal.
    const idsOk =
      this.isPassportValid ||
      this.isNationalValid ||
      !isInternalLikeDepartment(patient?.incidentDepartmentId);
    if (!idsOk) {
      return patient?.nationalityId == NationalityEnum.Egyptian
        ? 'NEDSS.HOME.GENERAL_DATA_COMPLETION.NATIONAL_ID'
        : 'NEDSS.HOME.GENERAL_DATA_COMPLETION.PASSPOR_NO';
    }
    return null;
  }

  getResidenceInfoInvalidFieldLabel(patient: any): string | null {
    return this.pickInvalidField([
      [this.isHomeGovernmentValid, 'NEDSS.HOME.GENERAL_DATA_RESIDENCEINFO.GOVERNMENT'],
      [this.isHomeHealthAdministrationValid, 'NEDSS.HOME.GENERAL_DATA_RESIDENCEINFO.ADMINISTRATION'],
      [this.isHomeCityValid, 'NEDSS.HOME.GENERAL_DATA_RESIDENCEINFO.STATEANDCITY'],
      [this.isHomeHealthOfficeIdValid, 'NEDSS.HOME.GENERAL_DATA_RESIDENCEINFO.HEALTHOFFICE'],
      [this.isAdressValid, 'NEDSS.HOME.GENERAL_DATA_RESIDENCEINFO.DETAILADDRESS'],
    ]);
  }

  toYmdDate(value: any): string | null {
    if (value == null || value === '') return null;
    const d = new Date(value);
    if (isNaN(d.getTime())) return null;
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  checkFeverDateNotAfterDiscovery(feverDate: any, caseDiscoveryDate: any): boolean {
    const fever = this.toYmdDate(feverDate);
    const discovery = this.toYmdDate(caseDiscoveryDate);
    return !fever || !discovery || fever <= discovery;
  }

  caseCreatedDate(patient: any): any {
    return patient?.id ? patient?.createdDate ?? patient?.CreatedDate ?? null : null;
  }

  caseDiscoveryUpperBound(patient: any): Date | null {
    return this.earliestDateBound(new Date(), this.caseCreatedDate(patient));
  }

  isDateOnOrAfter(date: any, reference: any): boolean {
    const d = this.toYmdDate(date);
    const r = this.toYmdDate(reference);
    return !d || !r || d >= r;
  }

  private boundDateCache = new Map<string, Date>();

  private toBoundDate(key: string | null): Date | null {
    if (!key) return null;
    let date = this.boundDateCache.get(key);
    if (!date) {
      date = new Date(key + 'T00:00:00');
      this.boundDateCache.set(key, date);
    }
    return date;
  }

  latestDateBound(...values: any[]): Date | null {
    const keys = values.map((v) => this.toYmdDate(v)).filter((k): k is string => !!k);
    return keys.length ? this.toBoundDate(keys.sort()[keys.length - 1]) : null;
  }

  earliestDateBound(...values: any[]): Date | null {
    const keys = values.map((v) => this.toYmdDate(v)).filter((k): k is string => !!k);
    return keys.length ? this.toBoundDate(keys.sort()[0]) : null;
  }

  formatDateLabel(value: any): string | null {
    const key = this.toYmdDate(value);
    if (!key) return null;
    const [y, m, d] = key.split('-');
    return `${d}/${m}/${y}`;
  }

  birthDateUpperBound(patient: any): Date | null {
    const isInternal = isInternalLikeDepartment(patient?.incidentDepartmentId);
    return this.earliestDateBound(
      new Date(),
      patient?.caseDiscoveryDate,
      patient?.feverSymptoms?.feverDate,
      patient?.infectionDate,
      isInternal ? patient?.hospitalEntryDate : null,
      isInternal ? patient?.hospitalLeaveDate : null
    );
  }

  checkBirthDateOrder(patient: any): boolean {
    return this.isDateOnOrAfter(this.birthDateUpperBound(patient), patient?.birthDate);
  }

  private beforeBirthMessage(fieldAr: string, patient: any): string {
    return `${fieldAr} لا يمكن أن يكون قبل تاريخ الميلاد (${this.formatDateLabel(patient?.birthDate)})`;
  }

  lastInvalidFieldMessage: string | null = null;

  private pickInvalidField(items: Array<[boolean, string, string?]>): string | null {
    const failed = items.find(([valid]) => !valid);
    this.lastInvalidFieldMessage = failed?.[2] ?? null;
    return failed ? failed[1] : null;
  }

  getClinicalSymptomsInvalidFieldLabel(patient: any): string | null {
    return this.pickInvalidField([
      [this.isFeverDateValid, 'NEDSS.HOME.GENERAL_DATA_CLINICAL_SYMPTOMS.FEVER_DATE',
        `تاريخ الحمى يجب أن يكون قبل أو في نفس يوم تاريخ اكتشاف الحالة (${this.formatDateLabel(patient?.caseDiscoveryDate)})`],
      [this.isFeverDateAfterBirthValid, 'NEDSS.HOME.GENERAL_DATA_CLINICAL_SYMPTOMS.FEVER_DATE',
        this.beforeBirthMessage('تاريخ الحمى', patient)],
      [this.isFeverMaxTemperatureValid, 'NEDSS.HOME.GENERAL_DATA_CLINICAL_SYMPTOMS.FEVER_MAX_TEMP'],
    ]);
  }

  getDiagnosticsInvalidFieldLabel(patient: any): string | null {
    return this.pickInvalidField([
      [this.isPatientDiseasesValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.START_DISEASES'],
      [this.isSingleInitialDiagnosisValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.START_DISEASES',
        'يجب اختيار تشخيص مبدئي واحد فقط للحالة'],
      [this.isInitialDiagnosisNotRepeatedValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.START_DISEASES',
        'هذا التشخيص المبدئي مسجل بالفعل لنفس المريض، اختر تشخيصًا مختلفًا'],
      [this.isInfectionDateValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.INFECTIONDATE'],
      [this.isInfectionDateNotAfterDiscoveryValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.INFECTIONDATE',
        `تاريخ بداية الأعراض يجب أن يكون قبل أو في نفس يوم تاريخ اكتشاف الحالة (${this.formatDateLabel(patient?.caseDiscoveryDate)})`],
      [this.isInfectionDateAfterBirthValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.INFECTIONDATE',
        this.beforeBirthMessage('تاريخ بداية الأعراض', patient)],
      [this.isInfectionDateNotAfterFeverValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.INFECTIONDATE',
        `تاريخ بداية الأعراض يجب أن يكون قبل أو في نفس يوم تاريخ الحمى (${this.formatDateLabel(patient?.feverSymptoms?.feverDate)})`],
      [this.isHospitalEntryDateValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.HOSPITALENTRYDATE'],
      [this.isHospitalEntryDateOrderValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.HOSPITALENTRYDATE',
        'تاريخ دخول المستشفى يجب أن يكون بعد أو في نفس يوم تاريخ الميلاد وتاريخ بداية الأعراض، ولا يتجاوز اليوم'],
      [this.isHospitalLeaveDateOrderValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.HOSPITAL_LEAVE_DATE',
        'تاريخ الخروج من المستشفى يجب أن يكون بعد أو في نفس يوم تاريخ دخول المستشفى، ولا يتجاوز اليوم'],
      [this.isPatientHospitalNoValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.PATIENT_HOSPITAL_NO'],
      [this.isDoctorNameValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.DOCTOR_NAME'],
      [this.isHospitalLabSelectionValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.HOSPITAL_LAB_SELECTION'],
      [this.isOtherHospitalLabNameValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.OTHER_HOSPITAL_NAME'],
      [this.isSpecialLabNameValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.DELEGATED_TO'],
      [this.isHasLabTestValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.HAS_LAB_TEST'],
      [this.isLabPlaceValid, 'NEDSS.HOME.GENERAL_DATA_DIAGONOSISTIC_INFO.PLACE_LAB'],
    ]);
  }

  getFirstInvalidFieldLabel(patient: any): string | null {
    this.showValidationErrors = true;
    this.validateIncidentInfo(patient);
    const incident = this.getIncidentInfoInvalidFieldLabel(patient);
    if (incident) return incident;

    this.validateDemographicInfo(patient);
    const demographic = this.getDemographicInfoInvalidFieldLabel(patient);
    if (demographic) return demographic;

    this.validateResidenceInfo(patient);
    const residence = this.getResidenceInfoInvalidFieldLabel(patient);
    if (residence) return residence;

    this.validateClinicalSymptoms(patient);
    const clinical = this.getClinicalSymptomsInvalidFieldLabel(patient);
    if (clinical) return clinical;

    this.validateDiagnostics(patient);
    const diagnostics = this.getDiagnosticsInvalidFieldLabel(patient);
    if (diagnostics) return diagnostics;

    return null;
  }
}
