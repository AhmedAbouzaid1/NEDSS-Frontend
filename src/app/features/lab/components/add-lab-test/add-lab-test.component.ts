import { PatientDiseases } from './../../../home/general-data/models/patient-model';
import { Component, AfterViewInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { LookupsGetterService } from 'src/app/core/services/lookups-getter.service';
import { UserMessageService } from 'src/app/core/services/user.message.service';
import { UserService } from 'src/app/features/home/users/Services/user.service';
import { LabService } from '../../services/lab.service';
import { GeneralDataService } from 'src/app/features/home/general-data/services/general-data.service';
import { DatePipe } from '@angular/common';
import { NotificationService } from 'src/app/core/services/notificationService.service';
import {
  SingleDropdownSettings,
  MultipleDropdownSettings,
} from 'src/app/core/constants';
import { from } from 'rxjs';
import { concatMap, finalize, toArray } from 'rxjs/operators';
import { normalizeArabicForSearch } from 'src/app/core/shared/utilis/arabic-text';
import { BrucellaSerumIds, brucellaSecondSerumError, isBrucellaSecondSerum } from '../../models/brucella-lab-rules';
import { PagePermissionService } from 'src/app/core/services/page-permission.service';

const GENERAL_DATA_PAGE_ID = 2;

declare const bootstrap: any;

@Component({
  selector: 'app-add-lab-test',
  templateUrl: './add-lab-test.component.html',
  styleUrls: ['./add-lab-test.component.css'],
})
export class AddLabTestComponent {
  currentLang =
    localStorage.getItem('ls.currentLang') !== undefined &&
    localStorage.getItem('ls.currentLang') !== 'undefined'
      ? localStorage.getItem('ls.currentLang')
      : 'ar';
  patient: any;
  caseDiscoveryDate: string | null = null;
  patientChecks: [];
  allPatientChecks: any[] = [];
  brucellaSerumIds: BrucellaSerumIds | null = null;
  editingBrucellaSecondSerum = false;
  id: any;
  patientAddCheck = {
    id: null,
    diseaseGroupId: null,
    patientId: null,
    diseaseCheckId: null,
    dieaseLabTestId: null,
    diseaseLabTestResultId: null,
    getSampleDate: null,
    sampleSendDate: null,
    sampleDeliveryDate: null,
    labResultDate: null,
    labNumber: null,
    genotype: null,
    geneticNumber: null,
    labDensity: null,
  };
  checkFilter = {
    pageSize: 10,
    pageIndex: 0,
    sortColumn: '',
    sortOrder: '',
    searchText: '',
    patientId: null,
  };

  labChecks!: any[];
  selectedLabCheck: any;

  checkSamples!: any[];
  selectedCheckSample: any;

  labCheckResults!: any[];
  selectedLabCheckResult: any[] = [];

  noData: boolean = true;
  loadingPanel: boolean = false;
  labSamplesLoading: boolean = false;
  labChecksLoading: boolean = false;
  labCheckResultsLoading: boolean = false;
  diseasesLoading: boolean = false;
  diseaseGroupsLoading: boolean = false;
  first: number = 0;
  last: number = 0;
  pages: number = 0;

  singleDropdownSettings = {};
  multipleDropdownSettings = {};
  singleResultDropdownSettings = {};
  Diseasies: any[];
  filterdDisease: any[];

  readonly meningitisAndEncephalitisDiseaseGroupIds = [2, 23];
  readonly feverRashDiseaseGroupId = 5;
  readonly multiResultDiseaseGroupIds = [1, 19, 25, 27];
  readonly malariaDiseaseGroupId = 11;
  readonly malariaBloodFilm = { sample: ['blood', 'الدم'], labTest: ['blood film', 'شريحة دم'] };
  readonly malariaMultiResultSampleTests = [
    this.malariaBloodFilm,
    { sample: ['serum', 'السيرم'], labTest: ['serology (rdt)', 'سيرولوجى (الاختبار السريع)'] },
  ];

  underDeleting = {
    nameAr: '',
    id: null,
  };
  constructor(
    private translateService: TranslateService,
    private userMsg: UserMessageService,
    private route: ActivatedRoute,
    private labService: LabService,
    private datePipe: DatePipe,
    private lookupsService: LookupsGetterService,
    private notificationService: NotificationService,
    private generalDataService: GeneralDataService,
    private router: Router,
    private pagePermission: PagePermissionService
  ) {}

  get canOpenGeneralData(): boolean {
    return (
      !!this.id &&
      this.router.url.startsWith('/home/') &&
      this.pagePermission.canAccessPage(GENERAL_DATA_PAGE_ID)
    );
  }

  openGeneralData() {
    this.router.navigate(['/home/general-data'], {
      queryParams: { pid: this.id },
    });
  }

  ngOnInit() {
    this.loadingPanel = true;
    this.id = this.route.snapshot.paramMap.get('id');
    console.log('id from route ',this.id);
    if (this.id != null) {
      this.getById(this.id);
    }
    this.labService.getBrucellaSerumIds().subscribe((result: any) => {
      this.brucellaSerumIds = result?.data ?? null;
    });

    this.singleDropdownSettings = SingleDropdownSettings;
    this.multipleDropdownSettings = {
      ...MultipleDropdownSettings,
      textField: this.currentLang == 'ar' ? 'arabicName' : 'englishName',
      placeholder: this.currentLang == 'ar' ? 'اختر' : 'Choose',
    };
    this.singleResultDropdownSettings = {
      ...this.multipleDropdownSettings,
      singleSelection: true,
      closeDropDownOnSelection: true,
    };
    this.loadingPanel = false;
  }
  getLookups() {
    // this.getLabChecks();
    // this.getLabCheckResults();
    // this.getLabSamples();
    // this.getAllDiseasesGroup();

    setTimeout(() => {
      // const array = this.patient?.patientDiseases?.split(',');
      // this.filterdDisease = this.Diseasies?.filter(
      //   (x) => x.arabicName == array[0]
      // );
      this.filterdDisease = this.patient?.patientDiseasesList;
      // if (this.filterdDisease) {
      //   this.getLabSamples();
      // }
      // this.getAllDiseases();
      // for (let index = 1; index < array?.length; index++) {
      //   this.filterdDisease = this.filterdDisease.concat(
      //     this.Diseasies.filter((x) => x.arabicName == array[index])
      //   );
      // }
    }, 1000);
    setTimeout(() => {
      if (this.filterdDisease) {
        this.getLabSamples();
      } else{
        console.log('no disease');
      }
    }, 2000);
  }
  onItemSelect(item: any) {}
  onSelectAll(items: any) {}

  onSampleChanged() {
    if (this.selectedCheckSample != null) {
      this.patientAddCheck.diseaseCheckId = this.selectedCheckSample;
      this.getLabChecks();
      this.labChecks = null;
      this.labCheckResults = null;
      this.selectedLabCheckResult = [];
    } else {
      this.patientAddCheck.diseaseCheckId = null;
    }
  }

  onLabCheckChanged() {
    if (this.selectedLabCheck > 0) {
      this.patientAddCheck.dieaseLabTestId = this.selectedLabCheck;
      this.getLabCheckResults();
    } else {
      this.patientAddCheck.dieaseLabTestId = null;
      this.labCheckResults = null;
      this.selectedLabCheckResult = [];
    }
  }

  getLabChecks() {
    this.labChecksLoading = true;
    this.lookupsService
      .GetDiseaseLabTestByPatientId(
        this.patientAddCheck.diseaseGroupId,
        this.patientAddCheck.diseaseCheckId
      )
      .subscribe(
        (result: any) => {
          if (result != null && result != undefined) {
            this.labChecks = result.data;
            this.labChecks.unshift({
              id: null,
              arabicName: 'إختر',
              englishName: 'Select',
            });
            if (this.patientAddCheck.dieaseLabTestId > 0) {
              this.selectedLabCheck = this.labChecks.find(
                (item) => item.id === this.patientAddCheck.dieaseLabTestId
              )?.id;
            }
          }
          this.labChecksLoading = false;
        },
        (error) => {
          this.labChecksLoading = false;
          this.translateService
            .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
            .subscribe((res: string) => {
              this.userMsg.error(res);
            });
        }
      );
  }

  getLabCheckResults() {
    this.labCheckResultsLoading = true;
    this.lookupsService
      .GetDiseaseLabTestResultByPatientId(
        this.patientAddCheck.diseaseGroupId,
        this.patientAddCheck.diseaseCheckId,
        this.patientAddCheck.dieaseLabTestId
      )
      .subscribe(
        (result: any) => {
          if (result != null && result != undefined) {
            this.labCheckResults = result.data;
            if (this.patientAddCheck.diseaseLabTestResultId > 0) {
              this.selectedLabCheckResult = this.labCheckResults.filter(
                (item) =>
                  item.id === this.patientAddCheck.diseaseLabTestResultId
              );
            } else {
              this.selectedLabCheckResult = [];
            }
          }
          this.labCheckResultsLoading = false;
        },
        (error) => {
          this.labCheckResultsLoading = false;
          this.translateService
            .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
            .subscribe((res: string) => {
              this.userMsg.error(res);
            });
        }
      );
  }
  isMultiResultSelected(): boolean {
    return (
      this.multiResultDiseaseGroupIds.includes(Number(this.patientAddCheck.diseaseGroupId)) ||
      this.isMalariaMultiResultTestSelected()
    );
  }

  isMalariaMultiResultTestSelected(): boolean {
    return this.malariaMultiResultSampleTests.some((x) => this.isMalariaSampleTestSelected(x));
  }

  isMalariaBloodFilmSelected(): boolean {
    return this.isMalariaSampleTestSelected(this.malariaBloodFilm);
  }

  private isMalariaSampleTestSelected(x: { sample: string[]; labTest: string[] }): boolean {
    const sample = this.checkSamples?.find((item) => item.id == this.selectedCheckSample);
    const labTest = this.labChecks?.find((item) => item.id == this.selectedLabCheck);
    return (
      Number(this.patientAddCheck.diseaseGroupId) === this.malariaDiseaseGroupId &&
      this.lookupNameIn(sample, x.sample) &&
      this.lookupNameIn(labTest, x.labTest)
    );
  }

  private lookupNameIn(item: any, names: string[]): boolean {
    return [item?.englishName, item?.arabicName].some(
      (value) => value != null && names.includes(String(value).trim().toLowerCase())
    );
  }

  filterdDiseaseChange() {
    if (!this.isMultiResultSelected() && this.selectedLabCheckResult?.length > 1) {
      this.selectedLabCheckResult = this.selectedLabCheckResult.slice(0, 1);
    }
    if (!this.isMeningitisOrEncephalitisSelected()) {
      this.getLabSamples();
    }
  }

  isMeningitisOrEncephalitisSelected(): boolean {
    return this.meningitisAndEncephalitisDiseaseGroupIds.includes(
      Number(this.patientAddCheck.diseaseGroupId)
    );
  }

  isFeverRashSelected(): boolean {
    return Number(this.patientAddCheck.diseaseGroupId) === this.feverRashDiseaseGroupId;
  }

  isPcrPositiveSelected(): boolean {
    const test = this.labChecks?.find((t) => t.id === this.selectedLabCheck);
    const isPcr = /PCR/i.test(`${test?.englishName ?? ''} ${test?.arabicName ?? ''}`);
    return (
      isPcr &&
      (this.selectedLabCheckResult ?? []).some((r: any) => {
        const full = this.labCheckResults?.find((x) => x.id === r.id) ?? r;
        return /positive/i.test(full?.englishName ?? '') || /إيجاب|ايجاب/.test(full?.arabicName ?? '');
      })
    );
  }

  private clearHiddenConditionalFields() {
    if (!this.isMalariaBloodFilmSelected()) {
      this.patientAddCheck.labDensity = null;
    }
    if (!this.isFeverRashSelected()) {
      this.patientAddCheck.labNumber = null;
    }
    if (!this.isFeverRashSelected() || !this.isPcrPositiveSelected()) {
      this.patientAddCheck.genotype = null;
      this.patientAddCheck.geneticNumber = null;
    }
  }

  isDiseaseSelected(): boolean {
    return (
      this.patientAddCheck.diseaseGroupId != null &&
      this.patientAddCheck.diseaseGroupId !== ('' as any)
    );
  }
  getLabSamples() {
    this.labSamplesLoading = true;
    this.lookupsService
      .GetByPatientId(this.patientAddCheck.diseaseGroupId)
      .subscribe(
        (result: any) => {
          if (result != null && result != undefined) {
            this.checkSamples = result.data;
            this.checkSamples.unshift({
              id: null,
              arabicName: 'إختر',
              englishName: 'Select',
            });
            if (this.patientAddCheck.diseaseCheckId > 0) {
              this.selectedCheckSample = this.patientAddCheck.diseaseCheckId;
              this.getLabChecks();
              this.getLabCheckResults();
            }
          }
          this.labSamplesLoading = false;
        },
        (error) => {
          this.labSamplesLoading = false;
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
          this.Diseasies = result.data.filter(
            (g) => g.hasLab !== false || g.id == this.patientAddCheck.diseaseGroupId
          );
          if (this.patientAddCheck.diseaseGroupId > 0) {
            this.getLabSamples();
          }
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

  getAllDiseasesGroup() {
    this.diseaseGroupsLoading = true;
    this.lookupsService
      .getPageDiseaseGroups({ patientId: this.patientAddCheck.patientId })
      .subscribe(
        (result: any) => {
          if (result != null && result != undefined) {
            this.filterdDisease = result.data;
            this.filterdDisease.unshift({
              id: null,
              arabicName: 'إختر',
              englishName: 'Select',
            });
            if (this.patientAddCheck.diseaseGroupId > 0) {
              this.getLabSamples();
            }
            // const array = this.patient.patientDiseases.split(',');
            // this.filterdDisease=this.filterdDisease.filter( x => x.arabicName == array[0] )
            // for (let index = 1; index < array.length; index++) {
            //   this.filterdDisease = (this.filterdDisease.concat(this.Diseasies.filter( x => x.arabicName == array[index])))
            // }
          }

          this.diseaseGroupsLoading = false;
          this.loadingPanel = false;
        },
        (error) => {
          this.diseaseGroupsLoading = false;
          this.loadingPanel = false;
          this.translateService
            .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
            .subscribe((res: string) => {
              this.userMsg.error(res);
            });
        }
      );
  }

  getById(id: number) {
    this.labService.getBy(id).subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.patient = result.data;
          this.caseDiscoveryDate = this.datePipe.transform(this.patient?.caseDiscoveryDate, 'yyyy-MM-dd');
          if (!this.caseDiscoveryDate) this.loadCaseDiscoveryDate(id);
          this.checkFilter.patientId = this.patient.id;
          this.getPatientChecks();
          this.getAllPatientChecks();
        }
      },
      (error) => {
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }, () =>{
        this.getLookups();
      }
    );
  }
  getPatientChecks() {
    this.loadingPanel = true;
    this.labService.getPagePatientLabChecks(this.checkFilter).subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.patientChecks = result.data.patientLabChecks;
          if (
            this.patientChecks != undefined &&
            this.patientChecks.length == 0
          ) {
            this.noData = true;
            this.pages = 0;
          } else {
            this.noData = false;
            this.pages = result.data.totalCount;
            this.last = this.checkFilter.pageIndex * this.checkFilter.pageSize;
          }
        }
        this.loadingPanel = false;
      },
      (error) => {
        this.loadingPanel = false;
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  getAllPatientChecks() {
    this.labService
      .getPagePatientLabChecks({ ...this.checkFilter, pageIndex: 0, pageSize: 0 })
      .subscribe((result: any) => {
        this.allPatientChecks = result?.data?.patientLabChecks ?? [];
      });
  }

  brucellaSecondSerumMessage(): string | null {
    const candidate = {
      diseaseGroupId: this.patientAddCheck.diseaseGroupId,
      diseaseCheckId: this.selectedCheckSample,
    };
    if (!isBrucellaSecondSerum(this.brucellaSerumIds, candidate) || this.editingBrucellaSecondSerum) {
      return null;
    }
    return brucellaSecondSerumError(
      this.brucellaSerumIds,
      this.patientAddCheck.getSampleDate,
      this.allPatientChecks.filter((c) => c.id !== this.patientAddCheck.id)
    );
  }

  getCheckById(id: number) {
    this.labService.getPatientLabCheckById(id).subscribe(
      (result: any) => {
        this.patientAddCheck = result.data;
        this.editingBrucellaSecondSerum = isBrucellaSecondSerum(this.brucellaSerumIds, result.data);
        this.patientAddCheck.getSampleDate = this.datePipe.transform(
          this.patientAddCheck.getSampleDate,
          'yyyy-MM-dd'
        );
        this.patientAddCheck.sampleSendDate = this.datePipe.transform(
          this.patientAddCheck.sampleSendDate,
          'yyyy-MM-dd'
        );
        this.patientAddCheck.sampleDeliveryDate = this.datePipe.transform(
          this.patientAddCheck.sampleDeliveryDate,
          'yyyy-MM-dd'
        );
        this.patientAddCheck.labResultDate = this.datePipe.transform(
          this.patientAddCheck.labResultDate,
          'yyyy-MM-dd'
        );
        this.getAllDiseases();
        this.selectedCheckSample = this.patientAddCheck.diseaseCheckId;
        this.selectedLabCheck = this.labChecks?.find(
          (item) => item.id === this.patientAddCheck.dieaseLabTestId
        )?.id;
        this.selectedLabCheckResult = this.labCheckResults?.filter(
          (item) => item.id === this.patientAddCheck.diseaseLabTestResultId
        ) ?? [];
      },
      () => {
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  private loadCaseDiscoveryDate(id: number) {
    this.generalDataService.getBy(id).subscribe((res: any) => {
      this.caseDiscoveryDate = this.datePipe.transform(res?.data?.caseDiscoveryDate, 'yyyy-MM-dd');
    });
  }

  isSampleDateBeforeDiscovery(): boolean {
    const sample = this.datePipe.transform(this.patientAddCheck?.getSampleDate, 'yyyy-MM-dd');
    return !!sample && !!this.caseDiscoveryDate && sample < this.caseDiscoveryDate;
  }

  private toDay(value: any): string | null {
    return value ? this.datePipe.transform(value, 'yyyy-MM-dd') : null;
  }

  private floorFrom(candidates: { date: any; short: string }[]): { date: string; short: string } | null {
    for (const candidate of candidates) {
      const date = this.toDay(candidate.date);
      if (date) {
        return { date, short: candidate.short };
      }
    }
    return null;
  }

  sendDateFloor() {
    return this.floorFrom([{ date: this.patientAddCheck?.getSampleDate, short: 'سحب العينة' }]);
  }

  deliveryDateFloor() {
    return this.floorFrom([
      { date: this.patientAddCheck?.sampleSendDate, short: 'ارسال العينة' },
      { date: this.patientAddCheck?.getSampleDate, short: 'سحب العينة' },
    ]);
  }

  resultDateFloor() {
    return this.floorFrom([
      { date: this.patientAddCheck?.sampleDeliveryDate, short: 'استلام العينة' },
      { date: this.patientAddCheck?.sampleSendDate, short: 'ارسال العينة' },
      { date: this.patientAddCheck?.getSampleDate, short: 'سحب العينة' },
    ]);
  }

  isBeforeFloor(value: any, floor: { date: string } | null): boolean {
    const date = this.toDay(value);
    return !!date && !!floor && date < floor.date;
  }

  floorMessage(labelKey: string, floor: { date: string; short: string } | null): string {
    const label = this.translateService.instant('NEDSS.LAB_VIEW.ADD_PATIENT.' + labelKey);
    return floor ? `${label} يجب أن يكون في نفس يوم ${floor.short} أو بعده (${floor.date})` : '';
  }

  private dateOrderError(): string | null {
    const checks: [any, { date: string; short: string } | null, string][] = [
      [this.patientAddCheck?.sampleSendDate, this.sendDateFloor(), 'SAMPLE_SEND_DATE'],
      [this.patientAddCheck?.sampleDeliveryDate, this.deliveryDateFloor(), 'SAMPLE_DELIVERY_DATE'],
      [this.patientAddCheck?.labResultDate, this.resultDateFloor(), 'RESULT_DATE'],
    ];
    const failed = checks.find(([value, floor]) => this.isBeforeFloor(value, floor));
    return failed ? this.floorMessage(failed[2], failed[1]) : null;
  }

  saving = false;

  save() {
    if (this.saving) {
      return;
    }
    if (this.isSampleDateBeforeDiscovery()) {
      this.userMsg.error(`تاريخ سحب العينة لا يمكن أن يكون قبل تاريخ اكتشاف الحالة (${this.caseDiscoveryDate})`);
      return;
    }
    const dateOrderError = this.dateOrderError();
    if (dateOrderError) {
      this.userMsg.error(dateOrderError);
      return;
    }
    const brucellaError = this.brucellaSecondSerumMessage();
    if (brucellaError) {
      this.userMsg.error(brucellaError);
      return;
    }
    if (this.validateRequiredData()) {
      if (this.patientAddCheck.id == null && this.selectedLabCheckResult?.length > 1) {
        const modalElement = document.getElementById('confirmMultiResultModal');
        if (modalElement) {
          bootstrap.Modal.getOrCreateInstance(modalElement).show();
          return;
        }
      }
      this.submitLabCheck();
    } else {
      this.userMsg.error('يجب ادخال كل الحقول');
    }
  }

  submitLabCheck() {
    if (this.saving) {
      return;
    }
    this.clearHiddenConditionalFields();
    this.patientAddCheck.patientId = this.id;
    if (this.patientAddCheck.id == null) {
      const resultIds = this.selectedLabCheckResult?.length
        ? this.selectedLabCheckResult.map((r) => r.id)
        : [null];
      this.saving = true;
      from(resultIds)
        .pipe(
          concatMap((resultId) =>
            this.labService.addPatientLabCheck({
              ...this.patientAddCheck,
              diseaseLabTestResultId: resultId,
            })
          ),
          toArray(),
          finalize(() => (this.saving = false))
        )
        .subscribe(
          (responses: any[]) => {
            this.translateService
              .get('NEDSS.COMMON.SENT_SUCESSFULLY')
              .subscribe((res: string) => {
                this.userMsg.success(res);
              });
            this.getById(this.id);
            this.resetLabCheck();
          },
          (error) => {
            this.translateService
              .get('NEDSS.COMMON.SENT_FAILD')
              .subscribe((res: string) => {
                this.userMsg.error(res);
              });
          }
        );
    } else this.update();
  }

  update() {
    this.saving = true;
    this.labService
      .updatePatientLabCheck({
        ...this.patientAddCheck,
        diseaseLabTestResultId: this.selectedLabCheckResult[0]?.id ?? null,
      })
      .pipe(finalize(() => (this.saving = false)))
      .subscribe(
        (response: any) => {
          if (response) {
            this.translateService
              .get('NEDSS.COMMON.UPDATE_SUCESSFULLY')
              .subscribe((res: string) => {
                this.userMsg.success(res);
              });
            this.getById(this.id);
            this.resetLabCheck();
          }
        },
        (error) => {
          this.translateService
            .get('NEDSS.COMMON.UPDATE_FAILD')
            .subscribe((res: string) => {
              this.userMsg.error(res);
            });
        }
      );
  }

  paginate(event: any) {
    this.first = event.first;
    this.last = event.last;
    //add one as primeng pagination is zero based ,so we convert it to one based to fit with the API
    this.checkFilter.pageIndex = event.page;
    this.checkFilter.pageSize = event.rows;
    this.getPatientChecks();
  }

  delete(id: number) {
    this.labService.deletePatientLabCheck(id).subscribe(
      (result: any) => {
        this.getById(this.id);
        this.translateService
          .get('NEDSS.COMMON.DELETED_SUCESSFULLY')
          .subscribe((res: string) => {
            this.userMsg.success(res);
          });
      },
      (error) => {
        this.translateService
          .get('NEDSS.COMMON.DELETED_FAILED')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }

  resetLabCheck() {
    this.patientAddCheck = {
      id: null,
      patientId: null,
      diseaseGroupId: null,
      diseaseCheckId: null,
      dieaseLabTestId: null,
      diseaseLabTestResultId: null,
      getSampleDate: null,
      sampleSendDate: null,
      sampleDeliveryDate: null,
      labResultDate: null,
      labNumber: null,
      genotype: null,
      geneticNumber: null,
      labDensity: null,
    };
    this.selectedCheckSample = null;
    this.selectedLabCheck = null;
    this.selectedLabCheckResult = [];
    this.editingBrucellaSecondSerum = false;
  }

  isNoSampleSelected(): boolean {
    if (this.selectedCheckSample == null) {
      return false;
    }
    const sample = this.checkSamples?.find((item) => item.id == this.selectedCheckSample);
    const name = normalizeArabicForSearch(sample?.arabicName).replace(/ء/g, '');
    return name === 'لا شي' || name === 'لاشي';
  }

  validateRequiredData(): boolean {
    if (
      this.patientAddCheck.dieaseLabTestId == null ||
      this.patientAddCheck.diseaseCheckId == null ||
      (this.patientAddCheck.getSampleDate == null && !this.isNoSampleSelected())
    )
      return false;
    return true;
  }

  nameToDelete(ele) {
    this.underDeleting.id = ele.id;
    this.underDeleting.nameAr = ele.diseaseName;
  }
}
