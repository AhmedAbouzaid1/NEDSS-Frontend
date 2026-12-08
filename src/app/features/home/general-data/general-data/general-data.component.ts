import { InvestigationService } from './../../investigation/services/investigation.service';
import { GeneralDataService } from './../services/general-data.service';
import { AfterViewInit, Component, ElementRef, HostListener, Input, NgZone, OnDestroy, QueryList, ViewChildren } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { UserMessageService } from 'src/app/core/services/user.message.service';
import { SharedDataService, SiblingCaseSeed } from '../services/shared-data.service';
import { FeverSymptoms, PatientModel, SentinelData } from '../models/patient-model';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from 'src/app/core/services/notificationService.service';
import { DatePipe } from '@angular/common';

import { LookupsGetterService } from 'src/app/core/services/lookups-getter.service';
import { DiseaseSpecialSymptomsService } from '../../dashboard/components/disease-special-symptoms/services/disease-special-symptoms.service';
import { Observable, Subscription } from 'rxjs';
import { GeneralDataEnum } from '../models/general-data.eums';
import { PagePermissionService } from 'src/app/core/services/page-permission.service';

@Component({
  selector: 'app-general-data',
  templateUrl: './general-data.component.html',
  styleUrls: ['./general-data.component.css']
})
export class GeneralDataComponent implements AfterViewInit, OnDestroy {
  @Input() finalTab2: boolean;
  loadingPanel: boolean = false;
  patient: PatientModel = new PatientModel();
  updating: boolean = false;
  dataSource: any;
  diseases!: any[];
  activeTab: number;
  isLoadingData: boolean = true;
  sectionsReady = [true, false, false, false, false];
  private lastAuxiliaryHydratedPatientId: number | null = null;

  private readonly LAB_SAMPLE_PAGE_IDS = [51, 8];
  private readonly INVESTIGATION_PAGE_ID = 10;
  private readonly GENERAL_DATA_PAGE_ID = 2;
  postSaveDialogVisible = false;
  postSaveFromEdit = false;
  savedPatientId: number | null = null;
  canEnterLabSample = false;
  canFillInvestigation = false;
  private postSaveLabApplicable = true;
  private postSaveInvestigationApplicable = true;
  canEnterAnotherPatient = false;
  canAddAnotherDiagnosis = false;
  private lastSavedInitialDiagnosisIds: number[] = [];

  siblingProgressVisible = false;
  siblingProgressStep = 0;
  siblingSourceCaseId: number | null = null;

  @ViewChildren('gdSection') sectionEls: QueryList<ElementRef<HTMLElement>>;
  activeSection = 'incident';
  collapsedSections: Record<string, boolean> = {};
  private sectionTrackingPausedUntil = 0;
  private scrollContainer: HTMLElement | Window | null = null;
  private scrollFrame = 0;

  constructor(
    private generalDataService: GeneralDataService,
    private translateService: TranslateService,
    private userMsg: UserMessageService,
    public sharedDataService: SharedDataService,
    private routerActive: ActivatedRoute,
    private lookupsService: LookupsGetterService,
    private notificationService: NotificationService,
    private router: Router,
    private datePipe: DatePipe,
    private diseaseSpecialSymptomsService: DiseaseSpecialSymptomsService,
    private investigaion: InvestigationService,
    private ngZone: NgZone,
    private pagePermission: PagePermissionService,
    private hostRef: ElementRef
  ) {
    this.activeTab = this.generalDataEnum.IncidentInfo;
    this.generalDataService.resetValidationState();

    const siblingSeed = this.sharedDataService.pendingSiblingCase;
    this.sharedDataService.pendingSiblingCase = null;
    this.generalDataService.excludedInitialDiagnosisIds =
      siblingSeed?.usedInitialDiagnosisIds ?? [];
    if (siblingSeed) {
      this.startSiblingCase(siblingSeed);
      return;
    }

    const pidParam = parseInt(
      this.routerActive.snapshot.queryParamMap.get('pid') ?? '',
      10
    );
    if (Number.isFinite(pidParam) && pidParam > 0) {
      this.sharedDataService.patientId = pidParam;
    }

    if (
      this.sharedDataService.patientId == null ||
      this.sharedDataService.patientId == undefined
    ) {
      this.sharedDataService.patientId =
        localStorage.getItem('patientId') != null
          ? parseInt(localStorage.getItem('patientId'))
          : 0;
    }
    if (
      this.sharedDataService.patientId != null &&
      this.sharedDataService.patientId > 0
    ) {
      localStorage.setItem(
        'patientId',
        this.sharedDataService.patientId.toString()
      );
      this.activeAllTabs = true;
      this.sharedDataService.isEditMode = true;
      this.getById(this.sharedDataService.patientId);
    } else {
      this.isLoadingData = false;
      this.revealSections();
      this.sharedDataService.isEditMode = false;
    }
  }

  private startSiblingCase(seed: SiblingCaseSeed): void {
    this.siblingSourceCaseId = seed.sourceCaseId;
    this.siblingProgressStep = 2;
    this.siblingProgressVisible = true;
    localStorage.removeItem('patientId');
    this.sharedDataService.patientId = seed.sourceCaseId;
    this.sharedDataService.isEditMode = true;
    this.sharedDataService.ShowSentinel = false;
    this.sharedDataService.resetSentinelData();
    this.sharedDataService.setPatientObject(seed.patient);
    this.patient = seed.patient;
    this.activeAllTabs = true;
    this.isLoadingData = false;
    this.revealSections();
    setTimeout(() => {
      this.siblingProgressStep = 3;
      setTimeout(() => {
        this.siblingProgressVisible = false;
        this.scrollToSection('diagnostics');
      }, 550);
    }, 1000);
  }

  get siblingUsedNames(): string {
    const used = this.generalDataService.excludedInitialDiagnosisIds;
    return (this.diseases || [])
      .filter((d) => used.includes(Number(d.id)))
      .map((d) => d.arabicName)
      .join(' ، ');
  }

  addAnotherDiagnosis(): void {
    const sourceId = this.savedPatientId;
    if (!sourceId) return;
    const used = Array.from(
      new Set<number>([
        ...this.generalDataService.excludedInitialDiagnosisIds,
        ...this.lastSavedInitialDiagnosisIds,
      ])
    );
    this.postSaveDialogVisible = false;
    this.siblingSourceCaseId = sourceId;
    this.siblingProgressStep = 1;
    this.siblingProgressVisible = true;
    const startedAt = Date.now();
    setTimeout(() => {
      this.siblingProgressStep = 2;
      this.generalDataService.getBy(sourceId).subscribe(
        (result: any) => {
          if (!result?.data) {
            this.failSiblingCase();
            return;
          }
          const seed: SiblingCaseSeed = {
            patient: this.buildSiblingPatient(result.data),
            sourceCaseId: sourceId,
            usedInitialDiagnosisIds: used,
          };
          const wait = Math.max(0, 1400 - (Date.now() - startedAt));
          setTimeout(() => {
            this.sharedDataService.pendingSiblingCase = seed;
            this.router
              .navigateByUrl('/home/redirect', { skipLocationChange: true })
              .then(() => this.router.navigate(['/home/general-data']));
          }, wait);
        },
        () => this.failSiblingCase()
      );
    }, 700);
  }

  private failSiblingCase(): void {
    this.siblingProgressVisible = false;
    this.siblingProgressStep = 0;
    this.translateService
      .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
      .subscribe((res: string) => this.userMsg.error(res));
    this.postSaveDialogVisible = true;
  }

  private buildSiblingPatient(data: any): PatientModel {
    this.preparePatientPayload(data);
    const p: any = Object.assign(new PatientModel(), data);
    const clearedKeys = [
      'id', 'createdBy', 'createdDate', 'totalCount',
      'mandatoryDataCompleted', 'insertedByLabId',
      'labOrganizationId', 'labGovernateId', 'labHealthAdministrationId',
      'labIncidentSourceId', 'labBranchId', 'labAreaId', 'labTypeId',
      'misInvistegationType', 'misInvistegationReason',
      'caseResultCategoryId', 'caseResultCategory', 'patientDiseasesNames',
      'finalDiagonistics', 'finalDiagnosisOtherText', 'finalDiagonisticsByTicket',
      'finalResult', 'finalResultId', 'diseaseSeverityId',
      'transferGovernmentId', 'transferHealthAdministrationId',
      'transferIncidentSourceId', 'transferIncidentSourceName',
      'hospitalLabSelection', 'otherHospitalLabName', 'regionalLabId',
      'specialLabId', 'specialLabSourceId', 'specialLabName',
      'specialLabGovernmentId', 'specialLabHealthAdministrationId',
      'respiratoryDiagnosisTypes', 'infectionDate',
      'haveChronicDisease', 'haveAnotherChronicDisease', 'anotherChronicDisease',
      'questionAnswers', 'patientDiseaseGroupQuestionAnswers', 'patientAnswers',
      'answerQuuetionForm',
    ];
    clearedKeys.forEach((key) => delete p[key]);
    p.isMigrated = false;
    p.insertedByLab = false;
    p.isHospitalLab = false;
    p.isCentralLabLab = false;
    p.isGovernmentLab = false;
    p.isMalariaLab = false;
    p.isRegionalLab = false;
    p.isSpecialLabLab = false;
    p.hasLabTest = null;
    p.respiratoryChoiceAvailable = false;
    p.patientDiseases = [];
    p.patientDiseasesGroups = [];
    p.finalDiagonisticsData = [];
    p.fields = [];
    p.feverSymptoms = new FeverSymptoms();
    p.clinicalSymptomIds = [];
    p.chronicDiseasesIds = [];
    return p as PatientModel;
  }

  private preparePatientPayload(data: any): void {
    this.generalDataService.normalizePatientApiPayload(data);
    ['caseDiscoveryDate', 'hospitalEntryDate', 'hospitalLeaveDate', 'incidentDate', 'infectionDate']
      .forEach((key) => (data[key] = this.datePipe.transform(data[key], 'yyyy-MM-dd')));
  }

  registerNewCase(): void {
    this.sharedDataService.patientId = 0;
    localStorage.removeItem('patientId');
    this.sharedDataService.setPatientObject(new PatientModel());
    this.sharedDataService.isEditMode = false;
    this.router
      .navigateByUrl('/home/redirect', { skipLocationChange: true })
      .then(() => {
        this.router
          .navigate(['/home/general-data'], { queryParams: { clear: 1 } })
          .then(() =>
            document
              .getElementById('general-data-top')
              ?.scrollIntoView({ behavior: 'smooth' })
          );
      });
  }

  get navSections(): { key: string; icon: string; title: string }[] {
    const ready = this.sectionsReady;
    return [
      { key: 'incident', icon: 'bi-megaphone', title: 'NEDSS.HOME.GENERAL_DATA_COMPLETION.REPORTING_DATA', show: true },
      { key: 'demographic', icon: 'bi-person-vcard', title: 'NEDSS.GENERAL_DATA_SIDEMENU.DEMOGRAPHIC_INFO', show: ready[1] },
      { key: 'residence', icon: 'bi-geo-alt', title: 'NEDSS.GENERAL_DATA_SIDEMENU.RESIDENCEINFO', show: ready[2] },
      { key: 'diagnostics', icon: 'bi-clipboard2-pulse', title: 'NEDSS.GENERAL_DATA_SIDEMENU.DIAGNOISTICIFO', show: ready[3] },
      { key: 'respiratory', icon: 'bi-lungs', title: 'NEDSS.GENERAL_DATA_SIDEMENU.RESPIRATORY_DIAGNOSIS', show: ready[3] && this.showRespiratoryDiagnosisSection },
      { key: 'clinical', icon: 'bi-thermometer-half', title: 'NEDSS.GENERAL_DATA_SIDEMENU.CLINICALSYMPTOMS', show: ready[3] },
      { key: 'special', icon: 'bi-list-check', title: 'NEDSS.GENERAL_DATA_SIDEMENU.SPECIALSYMTOMS', show: ready[4] && !!this.patient?.fields?.length },
      { key: 'sentinel', icon: 'bi-broadcast', title: 'NEDSS.GENERAL_DATA_SIDEMENU.SENTINEL', show: ready[4] && !!this.sharedDataService.ShowSentinel },
    ].filter(section => section.show);
  }

  get showRespiratoryDiagnosisSection(): boolean {
    return !!this.patient?.id && !!this.patient?.respiratoryChoiceAvailable;
  }

  trackSection = (_: number, section: { key: string }) => section.key;

  toggleSection(key: string): void {
    this.collapsedSections[key] = !this.collapsedSections[key];
  }

  scrollToSection(key: string): void {
    this.collapsedSections[key] = false;
    this.setActiveSection(key);
    this.sectionTrackingPausedUntil = Date.now() + 1000;
    const host = this.hostRef?.nativeElement as HTMLElement;
    host?.querySelector(`#gd-sec-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private setActiveSection(key: string): void {
    this.activeSection = key;
    setTimeout(() => {
      const nav = (this.hostRef?.nativeElement as HTMLElement)?.querySelector('.gd-nav') as HTMLElement | null;
      const chip = nav?.querySelector('.gd-nav__chip.is-active') as HTMLElement | null;
      if (!nav || !chip) return;
      const navRect = nav.getBoundingClientRect();
      const chipRect = chip.getBoundingClientRect();
      if (chipRect.left < navRect.left) {
        nav.scrollBy({ left: chipRect.left - navRect.left - 8 });
      } else if (chipRect.right > navRect.right) {
        nav.scrollBy({ left: chipRect.right - navRect.right + 8 });
      }
    });
  }

  ngAfterViewInit(): void {
    const host = this.hostRef?.nativeElement as HTMLElement;
    this.scrollContainer = (host?.closest('.rout-layout') as HTMLElement) || window;
    this.ngZone.runOutsideAngular(() => {
      this.scrollContainer!.addEventListener('scroll', this.onContainerScroll, { passive: true });
    });
  }

  private onContainerScroll = (): void => {
    if (this.scrollFrame) return;
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = 0;
      if (Date.now() < this.sectionTrackingPausedUntil) return;
      const key = this.findCurrentSection();
      if (key && key !== this.activeSection) {
        this.ngZone.run(() => this.setActiveSection(key));
      }
    });
  };

  private findCurrentSection(): string | null {
    const sections = this.sectionEls?.map(el => el.nativeElement) ?? [];
    if (!sections.length) return null;
    const container = this.scrollContainer;
    const isWindow = container === window;
    const el = isWindow ? document.documentElement : (container as HTMLElement);
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) {
      return sections[sections.length - 1].dataset['key'] ?? null;
    }
    const containerTop = isWindow ? 0 : el.getBoundingClientRect().top;
    const threshold = containerTop + 120;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= threshold) current = section;
    }
    return current.dataset['key'] ?? null;
  }

  private revealSections(): void {
    this.sectionsReady = [true, false, false, false, false];
    this.ngZone.runOutsideAngular(() => {
      for (let i = 1; i < this.sectionsReady.length; i++) {
        setTimeout(() => {
          this.ngZone.run(() => { this.sectionsReady[i] = true; });
        }, i * 150);
      }
    });
  }

  private isMobileView(): boolean {
    return typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767.98px)').matches;
  }

  private isFieldControl(el: HTMLElement | null): boolean {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
      el.isContentEditable === true;
  }

  @HostListener('focusin', ['$event'])
  onFieldFocusIn(event: FocusEvent): void {
    if (!this.isMobileView()) return;
    const target = event.target as HTMLElement;
    if (!this.isFieldControl(target)) return;
    setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  }

  private scrollToFirstError(): void {
    setTimeout(() => {
      const host = this.hostRef?.nativeElement as HTMLElement;
      if (!host) return;
      host.querySelectorAll<HTMLElement>('.gd-section').forEach(section => {
        const key = section.dataset['key'];
        if (key && this.collapsedSections[key] && section.querySelector('.form-text.text-danger')) {
          this.collapsedSections[key] = false;
        }
      });
    }, 100);
    if (!this.isMobileView()) return;
    setTimeout(() => {
      const host = this.hostRef?.nativeElement as HTMLElement;
      if (!host) return;
      const err = host.querySelector(
        '.form-text.text-danger'
      ) as HTMLElement | null;
      if (!err) return;
      const target =
        (err.closest('.form-group, .form-outline, [class*="col-"]') as HTMLElement) ||
        err;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  }

  getDiseases() {
    this.lookupsService.getAllDiseaseGroups().subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.diseases = result.data;
        }
      },
      (error) => {
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      },
    );
  }

  public currentTab: string = '/home/general-data/incident-info';
  private routerSubscription: Subscription;
  private patientObjectSub?: Subscription;
  ngOnInit() {
    this.routerSubscription = this.router.events.subscribe((event: any) => {
      this.currentTab = event.url?.split('?')[0] ?? this.currentTab;
    });

    this.getDiseases();
    const storedPidRaw = localStorage.getItem('patientId');
    const storedPid =
      storedPidRaw != null && storedPidRaw !== ''
        ? parseInt(storedPidRaw, 10)
        : NaN;
    const openingExistingPatientId =
      (this.sharedDataService.patientId != null &&
        this.sharedDataService.patientId > 0) ||
      (Number.isFinite(storedPid) && storedPid > 0);
    if (!openingExistingPatientId) {
      this.sharedDataService.setPatientObject(this.patient);
    }
    this.patientObjectSub = this.sharedDataService.getPatientObject().subscribe((patientObject) => {
      this.patient = patientObject;
      const rawId = patientObject?.id;
      const pid =
        rawId != null &&
          String(rawId).trim() !== '' &&
          !Number.isNaN(Number(rawId))
          ? Number(rawId)
          : null;
      if (pid != null && pid > 0) {
        if (this.lastAuxiliaryHydratedPatientId !== pid) {
          this.lastAuxiliaryHydratedPatientId = pid;
          this.getFields();
          this.getSentinel(pid);
        }
      } else {
        this.lastAuxiliaryHydratedPatientId = null;
      }
    });
  }

  routeDataConfig() {
    this.routerActive.data.subscribe(
      (res: any) => {
        this.patient = res.data;
      },
      (err) => { },
    );
  }
  getById(id: number) {
    this.generalDataService.getBy(id).subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.preparePatientPayload(result.data);
          this.sharedDataService.setPatientObject(result.data);
          this.patient = result.data;
          this.activeAllTabs = true;
          this.isLoadingData = false;
          this.revealSections();
        }
      },
      (error) => {
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
        this.isLoadingData = false;
        this.revealSections();
      },
    );
  }
  getFields() {
    let ids = this.patient.patientDiseases.map((a) => a.diseaseGroupId);
    this.diseaseSpecialSymptomsService
      .getForBuildFormByDiseaseId({
        diseaseGroupIds: ids,
        patientId: this.patient.id,
      })
      .subscribe(
        (res) => {
          this.patient.fields = res.data;
          if (this.patient?.fields?.length) {
            this.patient.fields = this.patient?.fields?.map((x) => {
              if (x.fieldType == 'checkBox') {
                x.answer = +x.listItem;
              }
              return x;
            });
          }
        },
        () => { },
      );
  }
  completedTabs: number = 0;
  finalTab: boolean;

  activeAllTabs: boolean = false;
  routes: string[] = [
    '/home/general-data/incident-info',
    '/home/general-data/demographic-info',
    '/home/general-data/residence-info',
    '/home/general-data/clinical-symptoms',
    '/home/general-data/diagnostic-info',
    '/home/general-data/special-symptoms',
    '/home/general-data/sentinel',
  ];
  addPatient() {
    try {
      let validationRes;
      switch (this.activeTab) {
        case this.generalDataEnum.IncidentInfo:
          validationRes = this.generalDataService.validateIncidentInfo(
            this.patient,
          );

          if (!(validationRes == -1))
            throw 'validation failed ' + validationRes;
          this.routingBasedOnCurrentPage(1);
          this.activeTab = this.generalDataEnum.DemographicInfo;
          break;

        case this.generalDataEnum.DemographicInfo:
          validationRes = this.generalDataService.validateDemographicInfo(
            this.patient,
          );
          if (!(validationRes == -1))
            throw 'validation failed ' + validationRes;
          this.routingBasedOnCurrentPage(2);
          this.activeTab = this.generalDataEnum.ResidenceInfo;
          break;

        case this.generalDataEnum.ResidenceInfo:
          validationRes = this.generalDataService.validateResidenceInfo(
            this.patient,
          );
          if (!(validationRes == -1))
            throw 'validation failed ' + validationRes;

          this.routingBasedOnCurrentPage(3);
          this.activeTab = this.generalDataEnum.ClinicalSymptoms;
          break;

        case this.generalDataEnum.ClinicalSymptoms:
          validationRes = this.generalDataService.validateClinicalSymptoms(
            this.patient,
          );
          if (!(validationRes == -1))
            throw 'validation failed ' + validationRes;
          this.routingBasedOnCurrentPage(4);
          this.activeTab = this.generalDataEnum.DiagnosticInfo;
          break;

        case this.generalDataEnum.DiagnosticInfo:
          validationRes = this.generalDataService.validateDiagnostics(
            this.patient,
          );

          if (!(validationRes == -1))
            throw 'validation failed ' + validationRes;

          this.routingBasedOnCurrentPage(5);
          if (this.patient.fields?.length) {
            this.activeTab = this.generalDataEnum.SpecialSymptom;
            this.finalTab = false;
          } else {
            if (this.sharedDataService.ShowSentinel) {
              this.finalTab2 = true;
              this.routingBasedOnCurrentPage(6);
              this.activeTab = this.generalDataEnum.Sentinal;
            } else {
              this.save();
            }
          }
          break;

        case this.generalDataEnum.SpecialSymptom:
          if (this.generalDataService.validatespecialSymptoms(this.patient)) {
            if (this.sharedDataService.ShowSentinel) {
              this.finalTab2 = true;
              this.routingBasedOnCurrentPage(6);
              this.activeTab = this.generalDataEnum.Sentinal;
            } else this.save();
          } else {
            throw 'validation failed';
          }

          break;
        default:
          //Revalidate (optional)
          // if (this.generalDataService.validateRequiredFields(this.patient)) throw 'final Validation error'
          this.save();
      }

      this.finalTab =
        (this.completedTabs >= 5 && !this.sharedDataService.ShowSentinel) ||
        (this.completedTabs >= 6 && this.sharedDataService.ShowSentinel);

      //if (this.activeAllTabs) {
      //  this.save();
      //}
    } catch (error) {
      console.error(error);
      const missingFieldLabel = this.getActiveTabInvalidFieldLabel();
      if (missingFieldLabel) {
        this.showMissingFieldError(missingFieldLabel);
      } else {
        this.translateService
          .get('NEDSS.COMMON.FILL_REQUIRED')
          .subscribe((msg) => {
            this.userMsg.warn(msg);
          });
      }
    }
  }

  private getActiveTabInvalidFieldLabel(): string | null {
    switch (this.activeTab) {
      case this.generalDataEnum.IncidentInfo:
        return this.generalDataService.getIncidentInfoInvalidFieldLabel(
          this.patient,
        );
      case this.generalDataEnum.DemographicInfo:
        return this.generalDataService.getDemographicInfoInvalidFieldLabel(
          this.patient,
        );
      case this.generalDataEnum.ResidenceInfo:
        return this.generalDataService.getResidenceInfoInvalidFieldLabel(
          this.patient,
        );
      case this.generalDataEnum.ClinicalSymptoms:
        return this.generalDataService.getClinicalSymptomsInvalidFieldLabel(
          this.patient,
        );
      case this.generalDataEnum.DiagnosticInfo:
        return this.generalDataService.getDiagnosticsInvalidFieldLabel(
          this.patient,
        );
      default:
        return null;
    }
  }

  routingBasedOnCurrentPage(varNum: number) {
    if (this.finalTab) this.save();
    this.completedTabs =
      this.completedTabs > varNum || this.completedTabs < varNum - 1
        ? this.completedTabs
        : varNum;
    // let routeToGo =
    //   this.completedTabs < varNum
    //     ? this.routes[this.completedTabs].split('/')
    //     : this.routes[varNum].split('/');
    // this.router.navigate(routeToGo);
  }

  save() {
    if (this.loadingPanel) return;
    try {
      const missingFieldLabel = this.generalDataService.getFirstInvalidFieldLabel(this.patient);
      if (missingFieldLabel) {
        this.showMissingFieldError(missingFieldLabel);
        this.scrollToFirstError();
        return;
      }
      this.loadingPanel = true;
      let ValidationResult = this.validatePatientRequiredData();
      if (ValidationResult == true) {
        this.patient.nationalId =
          this.patient.nationalId != null
            ? this.patient.nationalId.toString()
            : null;
        this.patient.passportNo =
          this.patient.passportNo != null
            ? this.patient.passportNo.toString()
            : null;
        this.patient.workAddress =
          this.patient.workAddress != null
            ? this.patient.workAddress.toString()
            : null;

        this.normalizeFeverSymptomsForApi(this.patient);
        this.capturePostSaveApplicability();

        if (this.patient.id == null) {
          const savedInitialDiagnosisIds =
            this.generalDataService.initialDiagnosisIdsOf(this.patient);
          this.generalDataService.add(this.patient).subscribe(
            (response: any) => {
              this.lastSavedInitialDiagnosisIds = savedInitialDiagnosisIds;
              if (response) {
                this.translateService
                  .get('NEDSS.COMMON.SENT_SUCESSFULLY')
                  .subscribe((res: string) => {
                    this.userMsg.success(res);
                    this.completedTabs = 0;
                    this.finalTab =
                      (this.completedTabs >= 5 &&
                        !this.sharedDataService.ShowSentinel) ||
                      (this.completedTabs >= 6 &&
                        this.sharedDataService.ShowSentinel);
                  });
                if (this.sharedDataService.ShowSentinel == true) {
                  this.addSentinel(response.data.id);
                  this.loadingPanel = false;
                }

                if (this.sharedDataService.ShowSentinel == true) {
                  this.investigaion.view = false;
                  this.loadingPanel = false;
                }
              }
              this.loadingPanel = false;

              //window.location.href = '/#/home/general-data/incident-info?clear=1';

              if (this.sharedDataService.ShowSentinel == false) {
                this.patient = new PatientModel();
                this.sharedDataService.setPatientObject(new PatientModel());
                this.loadingPanel = false;
                // window.location.href =
                //   '/#/home/general-data/incident-info?clear=1';
              }
              this.savedPatientId = response?.data?.id ?? null;
              this.postSaveFromEdit = false;
              this.openPostSaveDialog();
            },
            (error) => {
              this.translateService
                .get('NEDSS.COMMON.SENT_FAILD')
                .subscribe((res: string) => {
                  this.userMsg.error(res);
                });
              this.loadingPanel = false;
            },
          );
        } else {
          this.updating = true;
          const updatedPatientId = this.patient.id;
          const updatedInitialDiagnosisIds =
            this.generalDataService.initialDiagnosisIdsOf(this.patient);
          this.generalDataService.update(this.patient).subscribe(
            (response: any) => {
              if (response) {
                this.translateService
                  .get('NEDSS.COMMON.SENT_SUCESSFULLY')
                  .subscribe((res: string) => {
                    this.userMsg.success(res);

                    this.patient.patientDiseases.forEach((element) => {
                      if (
                        this.diseases.filter(
                          (o) => o.id == element.id && o.isSentinel,
                        ).length > 0
                      ) {
                        this.sharedDataService.ShowSentinel = true;
                      } else {
                      }
                    });

                    if (this.sharedDataService.ShowSentinel == true) {
                      this.addSentinel(this.patient.id);
                      this.sharedDataService.ShowSentinel = false;
                    }
                    this.sharedDataService.setPatientObject(new PatientModel());
                    this.patient = new PatientModel();
                    this.completedTabs = 0;
                    this.activeAllTabs = false;
                    this.sharedDataService.ShowSentinel = false;
                    this.finalTab =
                      (this.completedTabs >= 5 &&
                        !this.sharedDataService.ShowSentinel) ||
                      (this.completedTabs >= 6 &&
                        this.sharedDataService.ShowSentinel);
                    this.savedPatientId = updatedPatientId;
                    this.lastSavedInitialDiagnosisIds = updatedInitialDiagnosisIds;
                    this.postSaveFromEdit = true;
                    this.openPostSaveDialog();
                  });
              }

              this.loadingPanel = false;
            },
            (error) => {
              this.translateService
                .get('NEDSS.COMMON.SENT_FAILD')
                .subscribe((res: string) => {
                  this.userMsg.error(res);
                });
              this.loadingPanel = false;
              this.sharedDataService.setPatientObject(new PatientModel());
              this.patient = new PatientModel();
            },
          );
        }
      }
    } catch (error) {
      console.error(error);
      this.loadingPanel = false;
      const missingFieldLabel =
        this.generalDataService.getFirstInvalidFieldLabel(this.patient);
      if (missingFieldLabel) {
        this.showMissingFieldError(missingFieldLabel);
        this.scrollToFirstError();
      } else {
        this.translateService
          .get('NEDSS.COMMON.FILL_REQUIRED')
          .subscribe((msg) => {
            this.userMsg.warn(msg);
          });
      }
    }
  }

  private capturePostSaveApplicability() {
    const p = this.patient;
    const groupIds = (p?.patientDiseases || [])
      .map((d) => d?.diseaseGroupId)
      .filter((id) => id != null);
    const groups = (this.diseases || []).filter((g) => groupIds.includes(g.id));
    const anyGroup = (flag: string) =>
      groups.length == 0 || groups.some((g) => g[flag] !== false);
    const hasLabPlace = !!(
      p?.isCentralLabLab ||
      p?.isHospitalLab ||
      p?.isGovernmentLab ||
      p?.isMalariaLab ||
      p?.isSpecialLabLab
    );
    this.postSaveLabApplicable = hasLabPlace && anyGroup('hasLab');
    this.postSaveInvestigationApplicable = anyGroup('hasInvestigation');
  }

  private openPostSaveDialog() {
    this.canEnterLabSample =
      this.postSaveLabApplicable &&
      this.pagePermission.canAccessPage(this.LAB_SAMPLE_PAGE_IDS);
    this.canFillInvestigation =
      this.postSaveInvestigationApplicable &&
      this.pagePermission.canAccessPage(this.INVESTIGATION_PAGE_ID);
    this.canEnterAnotherPatient = this.pagePermission.canAccessPage(
      this.GENERAL_DATA_PAGE_ID
    );
    this.canAddAnotherDiagnosis =
      this.canEnterAnotherPatient && this.savedPatientId != null;
    this.postSaveDialogVisible = true;
  }

  goToLabSample() {
    this.postSaveDialogVisible = false;
    this.router.navigate(['/home/add-checks', this.savedPatientId]);
  }

  goToInvestigation() {
    this.postSaveDialogVisible = false;
    this.router.navigate([
      '/home/investigations/investigation-details',
      this.savedPatientId,
    ]);
  }

  enterAnotherPatient() {
    this.postSaveDialogVisible = false;
    this.router
      .navigateByUrl('/home/redirect', { skipLocationChange: true })
      .then(() => {
        this.router
          .navigate(['/home/general-data'], { queryParams: { clear: 1 } })
          .then(() =>
            document
              .getElementById('general-data-top')
              ?.scrollIntoView({ behavior: 'smooth' })
          );
      });
  }

  goToSearch() {
    this.postSaveDialogVisible = false;
    this.router.navigate(['home', 'search', 'fast-search']);
  }

  goToHome() {
    this.postSaveDialogVisible = false;
    this.router.navigate(['/home/welcome']);
  }

  private showMissingFieldError(fieldLabelKey: string) {
    const specificMessage = this.generalDataService.lastInvalidFieldMessage;
    if (specificMessage) {
      this.userMsg.warn(specificMessage);
      return;
    }
    this.translateService.get(fieldLabelKey).subscribe((fieldName: string) => {
      this.translateService
        .get('NEDSS.COMMON.FILL_REQUIRED_FIELD', { field: fieldName })
        .subscribe((msg: string) => {
          this.userMsg.warn(msg);
        });
    });
  }
  getSentinel(id: number) {
    this.generalDataService.getSentinelByPID(id).subscribe(
      (result: any) => {
        if (result != null && result != undefined) {
          this.sharedDataService.setSentinelDataObject(result.data);
        }
      },
      (error) => {
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      },
    );
  }
  addSentinel(patientId) {
    this.sharedDataService.getSentinelDataObject().subscribe(
      (r) => {
        r.patientID = patientId;
        for (let i = 0; i < Object.values(r).length; i++) {
          if (i > 1 && Object.values(r)[i] == null) {
            return;
          }
        }

        if (r.id > 0) {
          this.generalDataService.updateSentinel(r).subscribe(
            (result: any) => {
              if (result.data != null && result.data != undefined) {
                if (!this.updating) {
                  if (this.patient.patientDiseases.length > 0) {
                    var disease = this.patient.patientDiseases.filter(
                      (s) => s.isSentinel == true,
                    );
                    if (disease != null) {
                      this.investigaion.currentid = result.data.id;
                      this.investigaion.patient = this.patient;
                      this.investigaion.patientDiseases = disease;
                      this.investigaion.diseaseGroupID =
                        disease[0].diseaseGroupId;
                      let diseaseName = disease[0].router;
                      this.router.navigateByUrl(
                        'home/' +
                        diseaseName +
                        '/' +
                        patientId +
                        '/diseaseId/' +
                        disease[0].diseaseGroupId,
                      );
                    }
                  }
                }
              }
            },
            (error) => {
              this.translateService
                .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
                .subscribe((res: string) => {
                  this.userMsg.error(res);
                });
            },
          );
        } else {
          this.generalDataService.addSentinel(r).subscribe(
            (result: any) => {
              if (result.data != null && result.data != undefined) {
                if (this.patient.patientDiseases.length > 0) {
                  var disease = this.patient.patientDiseases.filter(
                    (s) => s.isSentinel == true,
                  );
                  if (disease != null) {
                    //;
                    this.investigaion.currentid = result.data.id;
                    this.investigaion.patient = this.patient;
                    this.investigaion.patientDiseases = disease;
                    this.investigaion.diseaseGroupID =
                      disease[0].diseaseGroupId;
                    let diseaseName = disease[0].router;
                    this.router.navigateByUrl(
                      'home/' +
                      diseaseName +
                      '/' +
                      patientId +
                      '/diseaseId/' +
                      disease[0].diseaseGroupId,
                    );
                  }
                }
              }
            },
            (error) => {
              this.translateService
                .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
                .subscribe((res: string) => {
                  this.userMsg.error(res);
                });
            },
          );
        }
      },
      (error) => {
        this.translateService
          .get('NEDSS.COMMON.INTERNAL_SERVER_ERROR')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      },
    );
  }

  validatePatientRequiredData(): boolean {
    if (!this.sharedDataService.ShowSentinel) {
      return true;
    }
    const r = this.sharedDataService.getSentinelSnapshot();
    const vals = Object.values(r ?? {});
    for (let i = 0; i < vals.length; i++) {
      if (i > 1 && vals[i] == null) {
        this.translateService
          .get('NEDSS.HOME.GENERAL_DATA_COMPLETION.SENTINEL_FIELDS_REQUIRED')
          .subscribe((msg: string) => {
            this.userMsg.warn(msg);
          });
        return false;
      }
    }
    return true;
  }
  ngOnDestroy(): void {
    this.scrollContainer?.removeEventListener('scroll', this.onContainerScroll);
    if (this.scrollFrame) cancelAnimationFrame(this.scrollFrame);
    this.patientObjectSub?.unsubscribe();
    this.sharedDataService.duplicateNationalIdMatchCount = 0;
    this.sharedDataService.setPatientObject(new PatientModel());
    this.sharedDataService.patientId = null;
    localStorage.removeItem('patientId');
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }
  public get generalDataEnum(): typeof GeneralDataEnum {
    return GeneralDataEnum;
  }
  onTabChange(activeTab) {
    this.activeTab = activeTab;
  }

  /**
   * API expects feverSymptoms.feverDurationType as int 1–3 (enum). PrimeNG "Select" uses null;
   * empty strings or 0 cause 400 model-binding errors.
   */
  private normalizeFeverSymptomsForApi(patient: PatientModel): void {
    if (!patient.feverSymptoms) {
      return;
    }
    const f = patient.feverSymptoms;
    const raw = f.feverDurationType as unknown;
    let n: number | null = null;
    if (raw !== null && raw !== undefined && raw !== '') {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 3) {
        n = parsed;
      }
    }
    f.feverDurationType = n ?? 3;
  }
}
