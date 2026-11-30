import { Component, OnInit } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { LookupsGetterService } from 'src/app/core/services/lookups-getter.service';
import { UserMessageService } from 'src/app/core/services/user.message.service';
import { LabService } from '../../services/lab.service';
import {
  SingleDropdownSettings,
  MultipleDropdownSettings,
} from 'src/app/core/constants';
import { Router } from '@angular/router';
import { GeneralDataService } from '../../../home/general-data/services/general-data.service';
import { debounce } from 'rxjs-compat/operator/debounce';
import { NationalityEnum } from '../../../home/general-data/models/nationality-enum';
import { SortEvent } from 'primeng/api';
@Component({
  selector: 'app-patient-checks',
  templateUrl: './patient-checks.component.html',
  styleUrls: ['./patient-checks.component.css'],
})
export class PatientChecksComponent implements OnInit {
  currentLang: string;
  dir: string;
  delay: boolean = false;
  timer: any;
  patientsFilter = {
    pageSize: 10,
    pageIndex: 0,
    sortColumn: 'createdDate',
    sortOrder: 'desc',
    searchText: '',
    id: null,
    patientId: null,
    nationalityId: null,
    homeGovernmentId: null,
    homeHealthAdministrationId: null,
    homeCityId: null,
    homeHealthOfficeId: null,
    homePrincipalityId: null,
    fullName: null,
    nationalId: null,
    passportNo: null,
    livingAddress: null,
    phoneNo: null,
    fromDate: null,
    toDate: null,
    diseaseGroupId: null,
    incidentDepartmentId: null,
    insertedByLab: null,
    firstTime: false,
    hasLabChecks: null,
    hasLabResult: null,
  };

  levelId: any;

  nationalities!: any[];
  selectedNationality: number = -1;

  governments!: any[];
  selectedGovernment: number = -1;

  healthAdministrations!: any[];
  selectedHealthAdministration: number;

  cities!: any[];
  selectedCity: -1;

  healthOffices!: any[];
  selectedHealthOffice: number;

  diseases!: any[];
  selectedDiseaseId: number = -1;

  departments: any[] = [];
  selectedDepartmentId: number = -1;
  departmentsLoading: boolean = false;

  loadingPanel: boolean = false;
  nationalitiesLoading: boolean = false;
  governmentsLoading: boolean = false;
  healthAdministrationsLoading: boolean = false;
  citiesLoading: boolean = false;
  healthOfficesLoading: boolean = false;
  diseasesLoading: boolean = false;
  isForeign: boolean = false;

  singleDropdownSettings = {};
  multipleDropdownSettings = {};

  patientsForLab: [];
  noData: boolean = true;
  loadError: boolean = false;
  first: number = 0;
  last: number = 0;
  pages: number = 0;
  hasNextPage: boolean = false;
  totalCount: number | null = null;
  countLoading: boolean = false;

  maxDate = new Date();
  minDate = new Date(1900, 0, 1);
  constructor(
    private translateService: TranslateService,
    private userMsg: UserMessageService,
    private lookupsService: LookupsGetterService,
    private labService: LabService,
    private router: Router,
    public generalDataService: GeneralDataService
  ) {}

  ngOnInit() {
    this.currentLang =
      localStorage.getItem('ls.currentLang') !== undefined &&
      localStorage.getItem('ls.currentLang') !== 'undefined'
        ? localStorage.getItem('ls.currentLang')
        : 'ar';
    this.dir = this.currentLang == 'ar' ? 'rtl' : 'ltr';

    this.levelId = JSON.parse(
      localStorage.getItem('ls.authorizationData')
    )?.user?.levelId;

    let incidentInfoLink = document.getElementById(
      'incidentInfo'
    ) as HTMLElement;
    incidentInfoLink?.classList.remove('active');
    this.loadingPanel = true;
    this.getLookups();
    this.singleDropdownSettings = SingleDropdownSettings;
    this.multipleDropdownSettings = MultipleDropdownSettings;
    this.loadingPanel = false;

    this.router.routerState.root.queryParams.subscribe((params) => {
      //alert(JSON.stringify(params)); // { orderby: "price" }
      if (params.done == null || params.done == undefined) {
        this.patientsFilter = {
          pageSize: 10,
          pageIndex: 0,
          sortColumn: 'createdDate',
          sortOrder: 'desc',
          searchText: '',
          id: null,
          patientId: null,
          nationalityId: null,
          homeGovernmentId: null,
          homeHealthAdministrationId: null,
          homeCityId: null,
          homeHealthOfficeId: null,
          homePrincipalityId: null,
          fullName: null,
          nationalId: null,
          passportNo: null,
          livingAddress: null,
          phoneNo: null,
          fromDate: null,
          toDate: null,
          diseaseGroupId: null,
    incidentDepartmentId: null,
          insertedByLab: null,
          hasLabChecks: null,
          hasLabResult: null,
          firstTime: false,
        };
      } else {
        this.patientsFilter = {
          pageSize: 10,
          pageIndex: 0,
          sortColumn: 'createdDate',
          sortOrder: 'desc',
          searchText: '',
          id: null,
          patientId: null,
          nationalityId: null,
          homeGovernmentId: null,
          homeHealthAdministrationId: null,
          homeCityId: null,
          homeHealthOfficeId: null,
          homePrincipalityId: null,
          fullName: null,
          nationalId: null,
          passportNo: null,
          livingAddress: null,
          phoneNo: null,
          fromDate: null,
          toDate: null,
          diseaseGroupId: null,
    incidentDepartmentId: null,
          insertedByLab: null,
          hasLabChecks: this.toNullableBoolean(params.done),
          hasLabResult: null,
          firstTime: true,
        };
        //alert("will search becuase filter");
        this.getPatients(true);
      }
    });
  }
  getLookups() {
    // this.getPatients();
    this.getNationalities();
    this.getGovernments();
    this.getAllDiseases();
    this.getDepartments();
  }

  onItemSelect(item: any) {}
  onSelectAll(items: any) {}

  onNationalityChanged() {
    if (this.selectedNationality > 0) {
      this.patientsFilter.nationalityId = this.selectedNationality;
      if (this.selectedNationality != NationalityEnum.Egyptian) this.isForeign = true;
      else this.isForeign = false;
    } else {
      this.patientsFilter.nationalityId = null;
      this.isForeign = false;
    }
  }

  onGovernmentChanged() {
    if (this.selectedGovernment > 0) {
      this.selectedHealthAdministration = -1;
      this.patientsFilter.homeGovernmentId = this.selectedGovernment;
      this.getHealthAdministration(this.patientsFilter.homeGovernmentId);
      this.getCities(this.patientsFilter.homeGovernmentId);
    } else {
      this.patientsFilter.homeGovernmentId = null;
      this.healthAdministrations = [];
      this.selectedHealthAdministration = null;
    }
  }

  onHealthAdministrationChanged() {
    if (this.selectedHealthAdministration > 0) {
      this.selectedCity = -1;
      this.patientsFilter.homeHealthAdministrationId =
        this.selectedHealthAdministration;
      this.getHealthOffices(this.patientsFilter.homeHealthAdministrationId);
    } else {
      this.patientsFilter.homeHealthAdministrationId = null;
      this.cities = [];
      this.selectedCity = null;
    }
  }

  onCityChanged() {
    if (this.selectedCity > 0) {
      this.patientsFilter.homeCityId = this.selectedCity;
    } else {
      this.patientsFilter.homeCityId = null;
      this.healthOffices = [];
      this.selectedHealthOffice = -1;
    }
  }

  onHealthOfficeChanged() {
    if (this.selectedHealthOffice > 0) {
      this.patientsFilter.homeHealthOfficeId = this.selectedHealthOffice;
    } else {
      this.patientsFilter.homeHealthOfficeId = null;
    }
  }

  toNullableBoolean(value: any): boolean | null {
    if (value === true || value === 'true') {
      return true;
    }
    if (value === false || value === 'false') {
      return false;
    }
    return null;
  }

  getPatients(firstTime?: boolean, skipCount?: boolean) {
    this.patientsFilter.hasLabChecks = this.toNullableBoolean(this.patientsFilter.hasLabChecks);
    this.patientsFilter.hasLabResult =
      this.patientsFilter.hasLabChecks === true
        ? this.toNullableBoolean(this.patientsFilter.hasLabResult)
        : null;
    //alert("has lab checks " + this.patientsFilter.hasLabChecks);
    this.patientsFilter.firstTime = firstTime;
    this.loadError = false;
    this.Delay();
    this.patientsFilter.patientId = this.generalDataService.parsePatientId(this.patientsFilter.patientId);
    this.labService.getPatients(this.patientsFilter).subscribe(
      (result: any) => {
        this.RemoveDelay();
        this.loadError = false;
        this.patientsForLab = result?.data ?? [];
        if (this.patientsForLab.length == 0) {
          this.noData = true;
          this.pages = 0;
          this.hasNextPage = false;
          this.countLoading = false;
          this.totalCount = null;
          this.translateService
            .get('NOUR.NO_RESULTS')
            .subscribe((msg) => this.userMsg.warn(msg));
        } else {
          this.noData = false;
          this.hasNextPage =
            result.data[0].hasNextPage === true &&
            result.data.length >= this.patientsFilter.pageSize;
          this.last =
            this.patientsFilter.pageIndex * this.patientsFilter.pageSize;
          if (!skipCount) this.fetchCount(this.patientsFilter);
        }
      },
      (error) => {
        this.RemoveDelay();
        this.noData = false;
        this.loadError = true;
        this.patientsForLab = [];
        this.pages = 0;
        this.hasNextPage = false;
        this.translateService
          .get('NEDSS.COMMON.COULD_NOT_LOAD_RESULTS')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  search() {
    this.patientsFilter.pageIndex = 0;
    this.first = 0;
    this.getPatients();
  }

  sort(event: SortEvent) {
    const order = event.order == -1 ? 'desc' : 'asc';
    if (
      this.patientsFilter.sortOrder == order &&
      this.patientsFilter.sortColumn == event.field
    )
      return;
    this.patientsFilter.sortOrder = order;
    this.patientsFilter.sortColumn = event.field;
    if (this.patientsForLab?.length) {
      this.patientsFilter.pageIndex = 0;
      this.first = 0;
      this.getPatients(false, true);
    }
  }

  previousPage() {
    if (this.patientsFilter.pageIndex > 0) {
      this.patientsFilter.pageIndex--;
      this.first = this.patientsFilter.pageIndex * this.patientsFilter.pageSize;
      this.getPatients(false, true);
    }
  }

  nextPage() {
    if (this.hasNextPage) {
      this.patientsFilter.pageIndex++;
      this.first = this.patientsFilter.pageIndex * this.patientsFilter.pageSize;
      this.getPatients(false, true);
    }
  }

  onPageSizeChange(newSize: number) {
    this.patientsFilter.pageSize = newSize;
    this.patientsFilter.pageIndex = 0;
    this.first = 0;
    this.getPatients(false);
  }

  private fetchCount(filter: any) {
    const skip = ['pageSize', 'pageIndex', 'sortColumn', 'sortOrder', 'searchText', 'filterType', 'firstTime'];
    const hasFilter = Object.keys(filter).some(k => !skip.includes(k) && filter[k] != null && filter[k] !== '' && filter[k] !== false);
    if (!hasFilter) {
      this.totalCount = null;
      return;
    }
    if (!this.hasNextPage) {
      this.countLoading = false;
      this.totalCount =
        filter.pageIndex * filter.pageSize + this.patientsForLab.length;
      return;
    }
    this.countLoading = true;
    this.totalCount = null;
    this.labService.getPatientsCount({ ...filter }).subscribe(
      (res: any) => {
        this.countLoading = false;
        if (res?.data?.length > 0) {
          this.totalCount = res.data[0].totalCount;
        }
      },
      () => { this.countLoading = false; }
    );
  }

  getNationalities() {
    this.nationalitiesLoading = true;
    this.lookupsService.getAllNationalitys().subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.nationalities = [
            { id: -1, arabicName: 'إختر', englishName: 'Select' },
          ];
          result.data.forEach((nat) => {
            this.nationalities.push(nat);
          });
        }
        this.nationalitiesLoading = false;
        this.loadingPanel = false;
      },
      (error) => {
        this.nationalitiesLoading = false;
        this.loadingPanel = false;
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  getGovernments() {
    this.governmentsLoading = true;
    this.lookupsService.getAllGovernments().subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.governments = [
            { id: -1, arabicName: 'إختر', englishName: 'Select' },
          ];
          result.data.forEach((nat) => {
            this.governments.push(nat);
          });

          // if (this.levelId != 1) {
          //   this.selectedGovernment = JSON.parse(localStorage.getItem('ls.authorizationData')).user.govenmentId;
          //   this.onGovernmentChanged();
          // }
        }
        this.governmentsLoading = false;
        this.loadingPanel = false;
      },
      (error) => {
        this.governmentsLoading = false;
        this.loadingPanel = false;
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  getHealthAdministration(governmentID: any) {
    this.healthAdministrationsLoading = true;
    this.lookupsService
      .getPageHealthAdministrations({ governmentID: governmentID })
      .subscribe(
        (result: any) => {
          if (result != null && result != undefined) {
            this.healthAdministrations = [
              { id: -1, arabicName: 'إختر', englishName: 'Select' },
            ];
            result.data.forEach((nat) => {
              this.healthAdministrations.push(nat);
            });

            // if (this.levelId != 1 && this.levelId != 2) {
            //   this.selectedHealthAdministration = JSON.parse(localStorage.getItem('ls.authorizationData')).user.healthAdministrationId;
            //   this.onHealthAdministrationChanged();
            // }
          }
          this.healthAdministrationsLoading = false;
          this.loadingPanel = false;
        },
        (error) => {
          this.healthAdministrationsLoading = false;
          this.loadingPanel = false;
          this.translateService
            .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
            .subscribe((res: string) => {
              this.userMsg.error(res);
            });
        }
      );
  }

  getCities(governmentID: any) {
    this.citiesLoading = true;
    this.lookupsService.getPageCitys({ governmentID: governmentID }).subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.cities = [{ id: -1, arabicName: 'إختر', englishName: 'Select' }];
          result.data.forEach((nat) => {
            this.cities.push(nat);
          });
          this.selectedHealthOffice = -1;
        }
        this.citiesLoading = false;
        this.loadingPanel = false;
      },
      (error) => {
        this.citiesLoading = false;
        this.loadingPanel = false;
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  getHealthOffices(healthAdministrationid: any) {
    //, reportingOrResidence: 2
    this.healthOfficesLoading = true;
    this.lookupsService
      .getPageIncidentSourceHospitals({
        healthAdministrationID: healthAdministrationid,
        forHome: true,
      })
      .subscribe(
        (result: any) => {
          if (result != null && result != undefined) {
            this.healthOffices = [
              { id: -1, arabicName: 'إختر', englishName: 'Select' },
            ];
            result.data.forEach((nat) => {
              this.healthOffices.push(nat);
            });
          }
          this.healthOfficesLoading = false;
          this.loadingPanel = false;
        },
        (error) => {
          this.healthOfficesLoading = false;
          this.loadingPanel = false;
          this.translateService
            .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
            .subscribe((res: string) => {
              this.userMsg.error(res);
            });
        }
      );
  }

  getAllDiseases() {
    this.diseasesLoading = true;
    this.lookupsService.getAllDiseaseGroups().subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.diseases = [
            { id: -1, arabicName: 'إختر', englishName: 'Select' },
          ];
          result.data
            .filter((g) => g.hasLab !== false)
            .forEach((nat) => {
              this.diseases.push(nat);
            });
        }
        this.diseasesLoading = false;
        this.loadingPanel = false;
      },
      (error) => {
        this.diseasesLoading = false;
        this.loadingPanel = false;
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  getDepartments() {
    this.departmentsLoading = true;
    this.lookupsService.getAllDepartments().subscribe(
      (result: any) => {
        this.departments = [
          { id: -1, arabicName: 'إختر', englishName: 'Select' },
          ...(result?.data ?? []),
        ];
        this.departmentsLoading = false;
      },
      (error) => {
        this.departmentsLoading = false;
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  setDepartmentValue() {
    this.patientsFilter.incidentDepartmentId =
      this.selectedDepartmentId == -1 ? null : this.selectedDepartmentId;
  }

  setDiseaseValue() {
    this.patientsFilter.diseaseGroupId =
      this.selectedDiseaseId == -1 ? null : this.selectedDiseaseId;
  }

  addPatientChecks(id: number) {}

  Delay() {
    this.delay = true;
    this.timer = setTimeout(() => {
      if (this.delay) {
        this.translateService
          .get('NOUR.WaitPlease')
          .subscribe((msg) => this.userMsg.info(msg));
      }
    }, 500);
  }
  RemoveDelay() {
    setTimeout(() => {
      this.delay = false;
      clearTimeout(this.timer);
    }, 0);
  }
}
