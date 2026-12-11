import { Component, OnInit } from '@angular/core';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { UserMessageService } from 'src/app/core/services/user.message.service';
import { InvestigationService } from '../../services/investigation.service';
import { AttachemntApiService } from 'src/app/core/services/attachemnt-api.service';
import { firstValueFrom } from 'rxjs';

export interface RiftAttachmentGroup {
  key: 'authoritiesNotificationAttachmentUrls' | 'animalDeathsVetNotificationAttachmentUrls' | 'caseVetNotificationAttachmentUrls' | 'bittenPersonsAttachmentUrls';
  oldFiles: string[];
  pendingFiles: File[];
}

@Component({
  selector: 'app-rift-valley',
  host: { class: 'investigation-form' },
  templateUrl: './rift-valley.component.html',
  styleUrls: ['./rift-valley.component.css']
})
export class RiftValleyComponent implements OnInit {
  riftValley: FormGroup;
  allFilledControlsCount = 0;
  allControllesCount = 0;
  patientName = '';
  currentId: any;

  readonly maxAttachmentFiles = 3;
  authoritiesAttachments: RiftAttachmentGroup = { key: 'authoritiesNotificationAttachmentUrls', oldFiles: [], pendingFiles: [] };
  animalDeathsVetAttachments: RiftAttachmentGroup = { key: 'animalDeathsVetNotificationAttachmentUrls', oldFiles: [], pendingFiles: [] };
  caseVetAttachments: RiftAttachmentGroup = { key: 'caseVetNotificationAttachmentUrls', oldFiles: [], pendingFiles: [] };
  bittenPersonsAttachments: RiftAttachmentGroup = { key: 'bittenPersonsAttachmentUrls', oldFiles: [], pendingFiles: [] };

  private get attachmentGroups(): RiftAttachmentGroup[] {
    return [this.authoritiesAttachments, this.animalDeathsVetAttachments, this.caseVetAttachments, this.bittenPersonsAttachments];
  }

  constructor(
    private investigationService: InvestigationService,
    private translateService: TranslateService,
    private userMsg: UserMessageService,
    private attachmentApi: AttachemntApiService,
  ) { }

  hasAttachments(group: RiftAttachmentGroup): boolean {
    return group.oldFiles.length > 0 || group.pendingFiles.length > 0;
  }

  onAttachmentSelect(group: RiftAttachmentGroup, input: EventTarget | null): void {
    const el = input as HTMLInputElement;
    if (!el?.files || el.files.length === 0) {
      return;
    }
    const availableSlots = this.maxAttachmentFiles - (group.oldFiles.length + group.pendingFiles.length);
    if (availableSlots <= 0) {
      this.userMsg.error(`الحد الأقصى ${this.maxAttachmentFiles} ملفات`);
      el.value = '';
      return;
    }
    let addedCount = 0;
    for (let i = 0; i < el.files.length && addedCount < availableSlots; i++) {
      const file = el.files[i];
      if (!group.pendingFiles.some((f) => f.name === file.name)) {
        group.pendingFiles.push(file);
        addedCount++;
      }
    }
    if (el.files.length > availableSlots) {
      this.userMsg.error(`تم قبول ${availableSlots} ملفات فقط (الحد الأقصى ${this.maxAttachmentFiles})`);
    }
    if (addedCount > 0) {
      this.userMsg.success('تم اختيار الملف بنجاح');
    }
    el.value = '';
  }

  openPendingAttachment(group: RiftAttachmentGroup, index: number): void {
    const file = group.pendingFiles[index];
    if (file) {
      window.open(URL.createObjectURL(file), '_blank');
    }
  }

  openSavedAttachment(url: string): void {
    if (url) {
      window.open(url, '_blank');
    }
  }

  removePendingAttachment(group: RiftAttachmentGroup, index: number): void {
    group.pendingFiles.splice(index, 1);
  }

  removeSavedAttachment(group: RiftAttachmentGroup, index: number): void {
    group.oldFiles.splice(index, 1);
  }

  private async uploadFiles(files: File[]): Promise<string[] | null> {
    if (!files.length) {
      return [];
    }
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const res: any = await firstValueFrom(this.attachmentApi.upload(fd));
      const urls = res?.data || res?.Data || [];
      if (!urls.length) {
        this.userMsg.error('لم يتم رفع الملفات. حاول مرة أخرى.');
        return null;
      }
      return urls;
    } catch {
      this.translateService.get('NEDSS.COMMON.SENT_FAILD').subscribe((msg: string) => this.userMsg.error(msg));
      return null;
    }
  }

  get legacyAnimalType(): string | null {
    const value = this.riftValley?.get('followD1MixingType')?.value;
    if (value == null || String(value).trim() === '') return null;
    return ['1', '2', '3', '4', '5'].includes(String(value)) ? null : String(value);
  }

  get healthFacilityVisitRows(): FormArray {
    return this.riftValley.get('healthFacilityVisits') as FormArray;
  }

  createHealthFacilityVisitRow(data?: any): FormGroup {
    const visitDate = data?.visitDate ?? data?.VisitDate;
    return new FormGroup({
      healthFacilityName: new FormControl(data?.healthFacilityName ?? data?.HealthFacilityName ?? null),
      visitDate: new FormControl(visitDate ? String(visitDate).substring(0, 10) : null),
      notes: new FormControl(data?.notes ?? data?.Notes ?? null),
    });
  }

  addHealthFacilityVisitRow(): void {
    this.healthFacilityVisitRows.push(this.createHealthFacilityVisitRow());
  }

  removeHealthFacilityVisitRow(index: number): void {
    this.healthFacilityVisitRows.removeAt(index);
  }

  private patchHealthFacilityVisits(data: any): void {
    const rows = this.healthFacilityVisitRows;
    rows.clear();
    const list = data?.healthFacilityVisits ?? data?.HealthFacilityVisits ?? [];
    if (list.length > 0) {
      list.forEach((item: any) => rows.push(this.createHealthFacilityVisitRow(item)));
    } else if (this.riftValley.get('healthFacilitiesBeforeReport').value == 1) {
      rows.push(this.createHealthFacilityVisitRow());
    }
  }

  ngOnInit() {
    this.patientName = [
      this.investigationService.patient.firstName,
      this.investigationService.patient.secondName,
      this.investigationService.patient.thirdName,
    ]
      .filter((name) => name != null && name !== '')
      .join(' ');

    this.riftValley = new FormGroup({
      contactSuspectedCase: new FormControl(),
      contactConfirmedCase: new FormControl(),
      contactDeceasedUnknownDisease: new FormControl(),
      followD1Type: new FormControl(),
      followD1MixingType: new FormControl(),
      painEyeSocket: new FormControl(),
      veterinaryServices: new FormControl(),
      neighboringHouses: new FormControl(),
      hemorrhagicRash: new FormControl(),
      bloodyVomiting: new FormControl(),
      followD1RelationshipSituation: new FormControl(),
      fromEndemicCountry: new FormControl(),
      endemicCountryName: new FormControl(),
      endemicCountryArrivalDate: new FormControl(),
      healthFacilitiesBeforeReport: new FormControl(),
      healthFacilityVisits: new FormArray([]),
      patientID: new FormControl(),
      diseaseGroupId: new FormControl(this.investigationService.diseaseGroupID),
      investigationCompletePercentage: new FormControl(),
      id: new FormControl(),
    });

    this.riftValley.valueChanges.subscribe(() => this.calculateCompletionPercentage());
    this.riftValley.get('healthFacilitiesBeforeReport').valueChanges.subscribe((value) => {
      if (value == 1) {
        if (this.healthFacilityVisitRows.length === 0) {
          this.healthFacilityVisitRows.push(this.createHealthFacilityVisitRow());
        }
      } else if (this.healthFacilityVisitRows.length > 0) {
        this.healthFacilityVisitRows.clear();
      }
    });
    this.currentId = this.investigationService.currentid;
    this.riftValley.controls['patientID'].setValue(this.currentId);
    this.riftValley.controls['diseaseGroupId'].setValue(this.investigationService.diseaseGroupID);

    this.investigationService.getByIdRiftValley(this.currentId).subscribe(
      (res) => {
        const data = res.data;
        const { healthFacilityVisits, ...rest } = data || {};
        this.riftValley.patchValue({
          ...rest,
          endemicCountryArrivalDate: rest?.endemicCountryArrivalDate ? String(rest.endemicCountryArrivalDate).substring(0, 10) : null,
        });
        this.patchHealthFacilityVisits(data);
        this.attachmentGroups.forEach((group) => {
          const pascal = group.key.charAt(0).toUpperCase() + group.key.slice(1);
          group.oldFiles = [...(data?.[group.key] ?? data?.[pascal] ?? [])];
          group.pendingFiles = [];
        });
        this.riftValley.controls['diseaseGroupId'].setValue(
          data?.diseaseGroupId ?? this.investigationService.diseaseGroupID
        );
        this.calculateCompletionPercentage();
      },
      () => {
        this.translateService
          .get('NEDSS.COMMON.SENT_FAILD')
          .subscribe((message: string) => {
            this.userMsg.error(message);
          });
      }
    );
  }

  async save() {
    Object.values(this.riftValley.controls).forEach((control) => {
      if (control.value === 'null') {
        control.setValue(null);
      }
    });

    if (this.attachmentGroups.some((g) => g.oldFiles.length + g.pendingFiles.length > this.maxAttachmentFiles)) {
      this.userMsg.error(`الحد الأقصى ${this.maxAttachmentFiles} ملفات لكل مرفق`);
      return;
    }
    const uploaded = await Promise.all(this.attachmentGroups.map((g) => this.uploadFiles(g.pendingFiles)));
    if (uploaded.some((u) => u === null)) {
      return;
    }
    const attachmentPayload: Record<string, string[]> = {};
    this.attachmentGroups.forEach((g, i) => {
      attachmentPayload[g.key] = [...g.oldFiles, ...(uploaded[i] as string[])];
    });
    const onSaved = () => {
      this.attachmentGroups.forEach((g) => {
        g.oldFiles = attachmentPayload[g.key];
        g.pendingFiles = [];
      });
      this.translateService
        .get('NEDSS.COMMON.SENT_SUCESSFULLY')
        .subscribe((message: string) => {
          this.userMsg.success(message);
        });
    };

    this.calculateCompletionPercentage();
    this.riftValley.controls['diseaseGroupId'].setValue(this.investigationService.diseaseGroupID);
    this.riftValley.controls['investigationCompletePercentage'].setValue(
      this.allControllesCount === 0
        ? 0
        : parseFloat(((this.allFilledControlsCount / this.allControllesCount) * 100).toFixed(2))
    );

    const healthFacilityVisits = (this.riftValley.value.healthFacilityVisits || [])
      .filter((r: any) => r.healthFacilityName || r.visitDate || r.notes)
      .map((r: any) => ({
        healthFacilityName: r.healthFacilityName || null,
        visitDate: r.visitDate || null,
        notes: r.notes || null,
      }));
    const payload = { ...this.riftValley.value, healthFacilityVisits, ...attachmentPayload };
    if (payload.id != null) {
      this.investigationService.updateRiftValley(payload).subscribe(onSaved, () => { });
    } else {
      this.investigationService.addInvestigationRiftValley(payload).subscribe(onSaved, () => { });
    }
  }

  calculateCompletionPercentage() {
    this.allFilledControlsCount = 0;
    const data = this.riftValley?.value ?? {};
    const excludedFields = ['id', 'patientID', 'diseaseGroupId', 'investigationCompletePercentage', 'createdDate', 'healthFacilityVisits'];
    this.allControllesCount = Object.keys(data).filter((key) => !excludedFields.includes(key)).length;

    Object.keys(data).forEach((key) => {
      if (
        !excludedFields.includes(key) &&
        data[key] !== null &&
        data[key] !== '' &&
        data[key] !== 'null'
      ) {
        this.allFilledControlsCount++;
      }
    });
  }
}
