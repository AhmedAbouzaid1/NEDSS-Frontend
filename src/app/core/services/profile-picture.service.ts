import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SessionService } from './session.service';

@Injectable({ providedIn: 'root' })
export class ProfilePictureService {
  private readonly picture$ = new BehaviorSubject<string | null>(null);

  constructor(private session: SessionService) {
    this.reloadFromSession();
  }

  get changes(): Observable<string | null> {
    this.reloadFromSession();
    return this.picture$.asObservable();
  }

  reloadFromSession(): void {
    const pic = this.session.getSession()?.user?.profilePic;
    const value = typeof pic === 'string' && pic.trim().length > 0 ? pic : null;
    if (value !== this.picture$.value) this.picture$.next(value);
  }

  set(profilePic: string | null | undefined): void {
    const value = profilePic && profilePic.trim().length > 0 ? profilePic : null;
    this.session.updateProfilePic(value);
    this.picture$.next(value);
  }

  setIfCurrentUser(userId: any, profilePic: string | null | undefined): void {
    const currentId = this.session.getSession()?.userId;
    if (userId != null && currentId != null && String(userId) === String(currentId)) {
      this.set(profilePic);
    }
  }
}
