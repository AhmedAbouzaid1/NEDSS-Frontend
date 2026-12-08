import { Component, Input, OnChanges, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { DialogModule } from 'primeng/dialog';
import { Subscription } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BaseAPIService } from '../../services/BaseAPI.service';
import { AuthService } from '../../services/auth.service';
import { SessionService } from '../../services/session.service';
import { SharedModule } from '../../shared/shared.module';

interface Notice {
  id: number;
  subject?: string;
  body?: string;
  createdDate?: string;
  expireDateTime?: string;
  filesUrls?: string[];
}

@Component({
  selector: 'app-notice-popup',
  standalone: true,
  imports: [CommonModule, TranslateModule, DialogModule, SharedModule],
  templateUrl: './notice-popup.component.html',
  styleUrls: ['./notice-popup.component.css'],
})
export class NoticePopupComponent implements OnInit, OnChanges, OnDestroy {
  @Input() blocked = false;
  @Input() lang = 'ar';

  notices: Notice[] = [];
  index = 0;
  visible = false;
  acknowledging = false;

  private readonly baseUrl = environment.baseApiUrl + 'Announcement/';
  private loadedForSession = false;
  private loginSub?: Subscription;

  constructor(
    private api: BaseAPIService,
    private auth: AuthService,
    private session: SessionService
  ) {}

  get current(): Notice | null {
    return this.notices[this.index] ?? null;
  }

  ngOnInit(): void {
    this.loginSub = this.auth.getUserLoggedIn().subscribe((loggedIn) => {
      if (loggedIn) {
        this.load();
      } else {
        this.loadedForSession = false;
        this.notices = [];
        this.visible = false;
      }
    });
    this.load();
  }

  ngOnChanges(): void {
    this.updateVisibility();
  }

  ngOnDestroy(): void {
    this.loginSub?.unsubscribe();
  }

  private load(): void {
    if (this.loadedForSession || !this.session.isValid()) return;
    this.loadedForSession = true;
    this.api.getInBackground(this.baseUrl + 'GetMyUnreadNotices').subscribe({
      next: (res: any) => {
        this.notices = res?.data ?? res?.Data ?? [];
        this.index = 0;
        this.updateVisibility();
      },
      error: () => (this.loadedForSession = false),
    });
  }

  private updateVisibility(): void {
    this.visible = !this.blocked && this.notices.length > 0;
  }

  prev(): void {
    if (this.index > 0) this.index--;
  }

  next(): void {
    if (this.index < this.notices.length - 1) this.index++;
  }

  goTo(i: number): void {
    this.index = i;
  }

  acknowledge(): void {
    const notice = this.current;
    if (!notice || this.acknowledging) return;
    this.acknowledging = true;
    this.api.create(`${this.baseUrl}MarkNoticeRead?id=${notice.id}`, {}).subscribe({
      next: () => this.removeCurrent(),
      error: () => this.removeCurrent(),
    });
  }

  later(): void {
    this.visible = false;
    this.notices = [];
  }

  private removeCurrent(): void {
    this.acknowledging = false;
    this.notices.splice(this.index, 1);
    if (this.index >= this.notices.length) this.index = Math.max(0, this.notices.length - 1);
    this.updateVisibility();
  }
}
