import { Routes } from '@angular/router';
import { adminGuard } from './guards/admin.guard';
import { authGuard } from './guards/auth.guard';
import { marketsGuard } from './guards/markets.guard';
import { onboardingAdminGuard } from './guards/onboarding-admin.guard';
import { onboardingCompleteGuard } from './guards/onboarding-complete.guard';
import { onboardingCredentialsGuard } from './guards/onboarding-credentials.guard';
import { onboardingMemberIdGuard } from './guards/onboarding-member-id.guard';
import { AdminShellComponent } from './layout/admin-shell/admin-shell.component';
import { LifeShellComponent } from './layout/life-shell/life-shell.component';
import { MarketsShellComponent } from './layout/markets-shell/markets-shell.component';
import { AdminComponent } from './pages/admin/admin.component';
import { ContactComponent } from './pages/contact/contact.component';
import { ExerciseComponent } from './pages/exercise/exercise.component';
import { FinanceComponent } from './pages/finance/finance.component';
import { JournalComponent } from './pages/journal/journal.component';
import { LifePhotosComponent } from './pages/life-photos/life-photos.component';
import { LifeWorkComponent } from './pages/life-work/life-work.component';
import { ManagementComponent } from './pages/management/management.component';
import { MarketsOverviewComponent } from './pages/markets/markets-overview/markets-overview.component';
import { MarketsLessonsComponent } from './pages/markets/markets-lessons/markets-lessons.component';
import { MarketsStatementsComponent } from './pages/markets/markets-statements/markets-statements.component';
import { MarketsAccountsComponent } from './pages/markets/markets-accounts/markets-accounts.component';
import { MarketsJourneyComponent } from './pages/markets/markets-journey/markets-journey.component';
import { MarketsPredictComponent } from './pages/markets/markets-predict/markets-predict.component';
import { MarketsPredictFreshComponent } from './pages/markets/markets-predict-fresh/markets-predict-fresh.component';
import { MarketsPredictBtcComponent } from './pages/markets/markets-predict-btc/markets-predict-btc.component';
import { MarketsPredictStreaksComponent } from './pages/markets/markets-predict-streaks/markets-predict-streaks.component';
import { TrackerNotesComponent } from './pages/tracker-notes/tracker-notes.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { WelcomeComponent } from './pages/welcome/welcome.component';

const lifeGuards = [authGuard, onboardingCompleteGuard];
const marketsGuards = [authGuard, onboardingCompleteGuard, marketsGuard];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'life/welcome' },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'privacy',
    loadComponent: () => import('./pages/privacy-policy/privacy-policy.component').then((m) => m.PrivacyPolicyComponent),
  },
  { path: 'privacy-policy', redirectTo: 'privacy', pathMatch: 'full' },
  {
    path: 'terms',
    loadComponent: () =>
      import('./pages/terms-of-service/terms-of-service.component').then((m) => m.TermsOfServiceComponent),
  },
  { path: 'terms-of-service', redirectTo: 'terms', pathMatch: 'full' },
  {
    path: 'security',
    loadComponent: () =>
      import('./pages/security-program/security-program.component').then((m) => m.SecurityProgramComponent),
  },
  {
    path: 'onboarding/credentials',
    canActivate: [authGuard, onboardingCredentialsGuard],
    loadComponent: () =>
      import('./pages/onboarding/onboarding-credentials.component').then((m) => m.OnboardingCredentialsComponent),
  },
  {
    path: 'onboarding/member-id',
    canActivate: [authGuard, onboardingMemberIdGuard],
    loadComponent: () =>
      import('./pages/onboarding/onboarding-member-id.component').then((m) => m.OnboardingMemberIdComponent),
  },
  {
    path: 'life',
    component: LifeShellComponent,
    canActivate: lifeGuards,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'welcome' },
      { path: 'welcome', component: WelcomeComponent },
      { path: 'exercise', component: ExerciseComponent },
      { path: 'management', component: ManagementComponent },
      { path: 'work', component: LifeWorkComponent },
      { path: 'journal', component: JournalComponent },
      { path: 'life', component: LifePhotosComponent },
      { path: 'contact', component: ContactComponent },
      { path: 'money', component: FinanceComponent, data: { workspace: 'money' } },
      { path: 'settings', component: SettingsComponent },
      { path: 'insights', component: ReportsComponent, data: { section: 'life' } },
      { path: 'insights/exercise', redirectTo: 'insights', pathMatch: 'full' },
      { path: 'insights/management', redirectTo: 'insights', pathMatch: 'full' },
      { path: 'insights/journal', redirectTo: 'insights', pathMatch: 'full' },
      { path: 'insights/banking', redirectTo: 'insights', pathMatch: 'full' },
    ],
  },
  {
    path: 'markets',
    component: MarketsShellComponent,
    canActivate: marketsGuards,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      { path: 'overview', component: MarketsOverviewComponent },
      {
        path: 'trade',
        component: FinanceComponent,
        data: { workspace: 'trading', tradingSection: 'trade' },
      },
      { path: 'interest', redirectTo: 'trade?tab=interest', pathMatch: 'full' },
      {
        path: 'research',
        component: FinanceComponent,
        data: { workspace: 'trading', tradingSection: 'research' },
      },
      { path: 'tracker', component: TrackerNotesComponent },
      { path: 'accounts', component: MarketsAccountsComponent },
      {
        path: 'personal',
        loadComponent: () =>
          import('./pages/markets/markets-personal/markets-personal.component').then((m) => m.MarketsPersonalComponent),
      },
      { path: 'statements', component: MarketsStatementsComponent },
      {
        path: 'trade-review',
        loadComponent: () =>
          import('./pages/markets/markets-trade-review/markets-trade-review.component').then((m) => m.MarketsTradeReviewComponent),
      },
      {
        path: 'earnings',
        loadComponent: () =>
          import('./pages/markets/markets-earnings/markets-earnings.component').then((m) => m.MarketsEarningsComponent),
      },
      {
        path: 'earnings/:symbol',
        loadComponent: () =>
          import('./pages/markets/markets-earnings/markets-company-earnings.component').then((m) => m.MarketsCompanyEarningsComponent),
      },
      { path: 'lessons', component: MarketsLessonsComponent },
      {
        path: 'lessons/report/:key',
        loadComponent: () =>
          import('./pages/markets/markets-lessons/markets-lesson-report.component').then((m) => m.MarketsLessonReportComponent),
      },
      { path: 'roadmap', component: MarketsJourneyComponent },
      { path: 'journey', redirectTo: 'roadmap', pathMatch: 'full' },
      {
        path: 'history',
        component: FinanceComponent,
        data: { workspace: 'trading', tradingSection: 'history' },
      },
      { path: 'predict', component: MarketsPredictComponent },
      { path: 'predict/fresh-start', component: MarketsPredictFreshComponent },
      {
        path: 'predict/restart',
        component: MarketsPredictFreshComponent,
        data: {
          freshStart: {
            title: 'Predict · New fresh start',
            amount: 5027.25,
            startAt: '2026-11-14T23:50',
            storageKey: 'predict-restart-v1',
          },
        },
      },
      { path: 'predict/btc-15', component: MarketsPredictBtcComponent, data: { asset: 'BTC' } },
      { path: 'predict/eth-15', component: MarketsPredictBtcComponent, data: { asset: 'ETH' } },
      { path: 'predict/doge-15', component: MarketsPredictBtcComponent, data: { asset: 'DOGE' } },
      { path: 'predict/sol-15', component: MarketsPredictBtcComponent, data: { asset: 'SOL' } },
      {
        path: 'predict/btc-15/streaks',
        component: MarketsPredictStreaksComponent,
        data: { series: 'KXBTC15M', locked: true },
      },
      {
        path: 'predict/eth-15/streaks',
        component: MarketsPredictStreaksComponent,
        data: { series: 'KXETH15M', locked: true },
      },
      {
        path: 'predict/doge-15/streaks',
        component: MarketsPredictStreaksComponent,
        data: { series: 'KXDOGE15M', locked: true },
      },
      {
        path: 'predict/sol-15/streaks',
        component: MarketsPredictStreaksComponent,
        data: { series: 'KXSOL15M', locked: true },
      },
      { path: 'predict/streaks', component: MarketsPredictStreaksComponent },
      {
        path: 'alerts',
        component: FinanceComponent,
        data: { workspace: 'trading', tradingSection: 'alerts' },
      },
      {
        path: 'analytics',
        component: ReportsComponent,
        data: { section: 'markets' },
      },
      { path: 'workspace', redirectTo: 'trade', pathMatch: 'full' },
      { path: 'execution', redirectTo: 'trade', pathMatch: 'full' },
    ],
  },
  {
    path: 'admin',
    component: AdminShellComponent,
    canActivate: [authGuard, onboardingAdminGuard, adminGuard],
    children: [{ path: '', component: AdminComponent }],
  },
  {
    path: 'logs',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/logs/logs.component').then((m) => m.LogsComponent),
  },
  { path: 'welcome', redirectTo: 'life/welcome', pathMatch: 'full' },
  { path: 'exercise', redirectTo: 'life/exercise', pathMatch: 'full' },
  { path: 'finance', redirectTo: 'life/money', pathMatch: 'full' },
  { path: 'management', redirectTo: 'life/management', pathMatch: 'full' },
  { path: 'work', redirectTo: 'life/work', pathMatch: 'full' },
  { path: 'journal', redirectTo: 'life/journal', pathMatch: 'full' },
  { path: 'reports', redirectTo: 'life/insights', pathMatch: 'full' },
  { path: 'contact', redirectTo: 'life/contact', pathMatch: 'full' },
  { path: '**', redirectTo: 'life/welcome' },
];
