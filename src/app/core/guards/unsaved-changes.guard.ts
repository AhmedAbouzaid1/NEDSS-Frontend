import { Injectable } from '@angular/core';
import { CanDeactivate } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { SessionService } from '../services/session.service';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

@Injectable({ providedIn: 'root' })
export class UnsavedChangesGuard implements CanDeactivate<HasUnsavedChanges> {
  constructor(private session: SessionService, private translate: TranslateService) {}

  canDeactivate(component: HasUnsavedChanges): boolean {
    if (!component?.hasUnsavedChanges?.() || !this.session.isValid()) {
      return true;
    }
    return window.confirm(this.translate.instant('NEDSS.COMMON.UNSAVED_PICTURE_WARNING'));
  }
}
