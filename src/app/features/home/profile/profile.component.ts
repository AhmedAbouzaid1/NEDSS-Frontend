import { Component, HostListener, ViewChild } from '@angular/core';
import { HasUnsavedChanges } from 'src/app/core/guards/unsaved-changes.guard';
import { ProfileService } from './profile.service';
import { TranslateService } from '@ngx-translate/core';
import { UserMessageService } from 'src/app/core/services/user.message.service';
import {
  PROFILE_IMAGE_ERROR_KEYS,
  ProfileImageError,
} from 'src/app/core/utils/profile-image';
import { ImageCropperDialogComponent } from 'src/app/core/components/image-cropper-dialog/image-cropper-dialog.component';
import { ProfilePictureService } from 'src/app/core/services/profile-picture.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
})
export class ProfileComponent implements HasUnsavedChanges {
  pictureChanged = false;
  systemUserId = null;
  profile: any = null;
  imageLoaded: boolean = false;
  loaded: boolean = false;
  imageSrc: string = 'assets/upload-image.webp';
  @ViewChild(ImageCropperDialogComponent) imageCropper?: ImageCropperDialogComponent;

  constructor(
    private profileService: ProfileService,
    private translateService: TranslateService,
    private userMsg: UserMessageService,
    private profilePicture: ProfilePictureService
  ) {}
  ngOnInit(): void {
    this.systemUserId = JSON.parse(
      localStorage.getItem('ls.authorizationData')
    ).userId;
    this.getProfile();
  }
  getProfile() {
    this.profileService.getProfileData(this.systemUserId).subscribe(
      (response: any) => {
        if (response) {
          this.profile = response.data;
        }
      },
      (error) => {
        console.error('Error in subscribe:', error); // Log the error to the console
        this.translateService
          .get('NEDSS.COMMON.SENT_FAILD')
          .subscribe((res: string) => {
            this.userMsg.error(res);
          });
      }
    );
  }
  updateProfile() {
    this.profileService
      .updateProfileData({
        profilePicture: this.profile.profilePicture,
        systemUserId: Number(this.systemUserId),
        fullName: this.profile.fullName,
        phoneNo: this.profile.phoneNumber,
        address: this.profile.address,
      })
      .subscribe(
        (response: any) => {
          if (response) {
            this.profilePicture.set(this.profile.profilePicture);
            this.pictureChanged = false;
            this.translateService
              .get('NEDSS.COMMON.SENT_SUCESSFULLY')
              .subscribe((res: string) => {
                this.userMsg.success(res);
              });
            // document.getElementById('profileModal').hidePopover();
            setTimeout(() => {
              this.getProfile();
            }, 200);
          }
        },
        (error) => {
          console.error('Error in subscribe:', error); // Log the error to the console
          this.translateService
            .get('NEDSS.COMMON.SENT_FAILD')
            .subscribe((res: string) => {
              this.userMsg.error(res);
            });
        }
      );
  }
  handleImageLoad() {
    this.imageLoaded = true;
  }
  handleInputChange(e) {
    const file = e?.dataTransfer ? e.dataTransfer.files[0] : e?.target?.files?.[0];
    if (e?.target) e.target.value = '';
    if (file) this.imageCropper?.open(file);
  }

  hasUnsavedChanges(): boolean {
    return this.pictureChanged;
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent) {
    if (this.pictureChanged) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  onImageCropped(dataUrl: string) {
    this.profile.profilePicture = dataUrl;
    this.pictureChanged = true;
    this.loaded = true;
  }

  onImageCropFailed(err: ProfileImageError) {
    this.translateService
      .get(PROFILE_IMAGE_ERROR_KEYS[err] ?? PROFILE_IMAGE_ERROR_KEYS.Unreadable)
      .subscribe((msg: string) => this.userMsg.warn(msg));
  }
}
