import { Injectable } from '@angular/core';
import {
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  CanActivate,
  CanActivateChild,
} from '@angular/router';
import { Observable, of } from 'rxjs';
import { UserMessageService } from '../services/user.message.service';
import { SessionService } from '../services/session.service';
import { REPORT_PERMISSIONS } from '../services/report-permissions';

@Injectable({
  providedIn: 'root',
})
export class NavigationGuard {
  AllRouts = [
    { Comingroute: 'chart', id: 1 },
    { Comingroute: 'general-data', id: 2 },
    { Comingroute: 'search', id: 3 },
    { Comingroute: 'general-data-completion', id: 4 },
    { Comingroute: 'repeated-records', id: 5 },
    { Comingroute: 'zero-notification', id: 6 },
    { Comingroute: 'immediate-notification', id: 6 },
    { Comingroute: 'lab-cases', id: 8 },
    { Comingroute: 'events', id: 9 },
    { Comingroute: 'investigations', id: 10 },
    { Comingroute: 'investigation-details', id: 10 },
    { Comingroute: 'complete-investigation', id: 10 },
    { Comingroute: 'h5n1', id: 10 },
    { Comingroute: 'brucella', id: 10 },
    { Comingroute: 'meningeal', id: 10 },
    { Comingroute: 'monkeypox', id: 10 },
    { Comingroute: 'rabies', id: 10 },
    { Comingroute: 'animal', id: 10 },
    { Comingroute: 'plague', id: 10 },
    { Comingroute: 'fever-rash', id: 10 },
    { Comingroute: 'rift-valley', id: 10 },
    { Comingroute: 'tetanus', id: 10 },
    { Comingroute: 'whooping-cough', id: 10 },
    { Comingroute: 'diphtheria', id: 10 },
    { Comingroute: 'hemorrhagic-fevers', id: 10 },
    { Comingroute: 'malaria', id: 10 },
    { Comingroute: 'schistosomiasis', id: 10 },
    { Comingroute: 'fasciola', id: 10 },
    { Comingroute: 'not-inferring', id: 12 },
    { Comingroute: 'population-data', id: 13 },
    { Comingroute: 'add-population-data', id: 13 },
    { Comingroute: 'populationExpectation', id: 13 },
    { Comingroute: 'increase-coefficient', id: 13 },
    { Comingroute: 'upload-excel-file.html', id: 13 },
    { Comingroute: 'preparations', id: 15 },
    { Comingroute: 'users', id: 16 },
    { Comingroute: 'connected-users', id: 16 },
    { Comingroute: 'add-user', id: 16 },
    { Comingroute: 'edit-user', id: 16 },
    { Comingroute: 'reports', id: 17 },
    { Comingroute: 'announcements', id: 18 },
    { Comingroute: 'help', id: 19 },
    { Comingroute: 'codes', id: 24 },
    { Comingroute: 'organization', id: 24 },
    { Comingroute: 'government', id: 24 },
    { Comingroute: 'dependency', id: 24 },
    { Comingroute: 'health-administration', id: 24 },
    { Comingroute: 'incident-source', id: 24 },
    { Comingroute: 'city', id: 24 },
    { Comingroute: 'principality', id: 24 },
    { Comingroute: 'diseases', id: 24 },
    { Comingroute: 'disease-checks', id: 24 },
    { Comingroute: 'patient-job-category', id: 24 },
    { Comingroute: 'patient-job', id: 24 },
    { Comingroute: 'device-type', id: 24 },
    { Comingroute: 'device-category', id: 24 },
    { Comingroute: 'disease-category', id: 24 },
    { Comingroute: 'disease-group', id: 24 },
    { Comingroute: 'disease-lab-checks', id: 24 },
    { Comingroute: 'disease-lab-checks-result', id: 24 },
    { Comingroute: 'lab-places', id: 24 },
    { Comingroute: 'unit-responsibility-level', id: 24 },
    { Comingroute: 'user-group', id: 24 },
    { Comingroute: 'department', id: 24 },
    { Comingroute: 'nationality', id: 24 },
    { Comingroute: 'health-office', id: 24 },
    { Comingroute: 'final-result', id: 24 },
    { Comingroute: 'case-result-category', id: 24 },
    { Comingroute: 'incident-source-type', id: 24 },
    { Comingroute: 'clinical-symptoms', id: 24 },
    { Comingroute: 'dashBoardControlers', id: 24 },
    { Comingroute: 'permissions', id: 25 },
    { Comingroute: 'add-roles', id: 25 },
    { Comingroute: 'disease-rules', id: 26 },
    { Comingroute: 'audit-trail', id: 27 },
    { Comingroute: 'disease-symptoms', id: 28 },
    { Comingroute: 'disease-clinical-symptoms', id: 98 },
    { Comingroute: 'dynamic-forms', id: 29 },
    { Comingroute: 'user-manual', id: 30 },
    { Comingroute: 'evaluation-questions', id: 31 },
    { Comingroute: 'system-settings', id: 93 },
    { Comingroute: 'control-panel', id: 50 },
    { Comingroute: 'data-fetch-days', id: 96 },
    { Comingroute: 'charts-tab-visibility', id: 97 },
    { Comingroute: 'patient-checks', id: 51 },
    { Comingroute: 'add-checks', id: 51 },
    { Comingroute: 'add-patient', id: 52 },
    { Comingroute: 'chat', id: 1 },
    { Comingroute: 'Notifications', id: 1 },
    { Comingroute: 'ari', id: 10 },
    { Comingroute: 'hepatitisViruses', id: 10 },
    { Comingroute: 'typhoid', id: 10 },
    { Comingroute: 'cholera', id: 10 },
    { Comingroute: 'severeFoodPoisoning', id: 10 },
    { Comingroute: 'bloodyDiarrhea', id: 10 },
    { Comingroute: 'filariasis', id: 10 },
    { Comingroute: 'trachoma', id: 10 },
    { Comingroute: 'leishmania', id: 10 },
    { Comingroute: 'visceral-leishmania', id: 10 },
    { Comingroute: 'tuberculosis', id: 10 },
    { Comingroute: 'diarrhea', id: 10 },
    { Comingroute: 'falseChickenpox', id: 10 },
    { Comingroute: 'leper', id: 10 },
    { Comingroute: 'mumbariPoisoning', id: 10 },
    { Comingroute: 'mumps', id: 10 },
    { Comingroute: 'hiv', id: 10 },
    { Comingroute: 'mers', id: 10 },
    { Comingroute: 'acute', id: 10 },
    { Comingroute: 'acute-flaccid-paralysis', id: 10 },
    { Comingroute: 'question-form', id: 94 },
    ...REPORT_PERMISSIONS.map((r) => ({ Comingroute: r.key, id: r.viewPageId })),
  ];
  filterdData: any;
  constructor(
    private router: Router,
    private userMsg: UserMessageService,
    private session: SessionService
  ) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    if (!this.session.isValid()) {
      this.session.clearSession();
      this.router.navigate(['/'], { queryParams: { returnUrl: state.url } });
      return of(false);
    }
    const authData = this.session.getSession();
    if (authData.emailId == 'admin@admin.com')
      return of(true);
    let userPremitedPages: any[] = authData.pages;
    let userPremitedPagesIds = [];
    userPremitedPages.forEach((element) => {
      userPremitedPagesIds.push(element.id);
    });
    this.filterdData = this.AllRouts.filter(
      (m) => m.Comingroute == (route.url[0] != null ? route.url[0].path : '')
    );
    const requiredPageId =
      this.filterdData[0] != null ? this.filterdData[0].id : 0;
    const surveyGrantsInvestigations =
      requiredPageId == 10 &&
      (userPremitedPagesIds.includes(200) ||
        userPremitedPagesIds.includes(201));
    if (
      !userPremitedPagesIds.includes(requiredPageId) &&
      !surveyGrantsInvestigations
    ) {
      this.userMsg.error('انت ليس لديك صلاحية الدخول');
      this.router.navigateByUrl('/home/welcome');
      return of(false);
    }
    return of(true);
  }

  // canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot):
  // boolean | Observable<boolean> | Promise<boolean> {
  //   return this.canActivate(route, state);
  // }
  // private getUserType(){
  //     return parseInt(JSON.parse(localStorage.getItem('ls.authorizationData')).userType);
  // }
  // private isUserLogged()
  // {
  //   return (localStorage.getItem('ls.authorizationData') != undefined && localStorage.getItem('ls.authorizationData')!="undefined");
  // }
}
