import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import {
  MarketsPersonalAccountCardDto,
  MarketsPersonalAccountWriteDto,
  MarketsPersonalCaptureDto,
  MarketsPersonalMonthPageDto,
  PersonalAccountSide,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

@Component({
  selector: 'app-markets-personal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    PageHeaderComponent,
  ],
  templateUrl: './markets-personal.component.html',
  styleUrl: './markets-personal.component.scss',
})
export class MarketsPersonalComponent implements OnInit, OnDestroy {
  private readonly api = inject(FinanceApiService);
  private readonly snack = inject(MatSnackBar);

  readonly months = MONTHS;
  readonly year = signal(new Date().getFullYear());
  readonly month = signal(new Date().getMonth() + 1);
  readonly page = signal<MarketsPersonalMonthPageDto | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly view = signal<'picture' | 'report'>('picture');
  readonly editor = signal<MarketsPersonalAccountCardDto | null>(null);
  readonly previewUrl = signal<string | null>(null);

  adding: PersonalAccountSide | null = null;
  draft: MarketsPersonalAccountWriteDto = this.emptyDraft('RECEIVABLE');
  balanceDraft: number | null = null;
  asOfDraft = '';
  payByDraft = '';
  contentsDraft = '';
  shotFile: File | null = null;
  private readonly readTried = new Set<string>();

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.clearPreview();
  }

  yearChoices(): number[] {
    const current = new Date().getFullYear();
    return [current + 1, current, current - 1, current - 2];
  }

  monthLabel(): string {
    return `${MONTHS[this.month() - 1]} ${this.year()}`;
  }

  load(): void {
    this.loading.set(true);
    this.api.personalAccounts(this.year(), this.month()).subscribe({
      next: (page) => {
        this.page.set(page);
        this.loading.set(false);
        const open = this.editor();
        if (open) {
          const fresh = [...page.receivables, ...page.payables].find((row) => row.id === open.id) ?? null;
          this.editor.set(fresh);
          if (fresh) {
            this.fillEditor(fresh);
          }
        }
        this.fillMissingFromScreenshots(page);
      },
      error: (err) => {
        this.loading.set(false);
        this.snack.open(formatHttpErrorDetail(err) || 'Could not load personal accounts', 'Dismiss', {
          duration: 7000,
        });
      },
    });
  }

  shiftMonth(delta: number): void {
    const date = new Date(this.year(), this.month() - 1 + delta, 1);
    this.year.set(date.getFullYear());
    this.month.set(date.getMonth() + 1);
    this.readTried.clear();
    this.closeEditor();
    this.load();
  }

  onPeriodChange(): void {
    this.readTried.clear();
    this.closeEditor();
    this.load();
  }

  startAdd(side: PersonalAccountSide): void {
    this.adding = side;
    this.draft = this.emptyDraft(side);
  }

  cancelAdd(): void {
    this.adding = null;
  }

  saveNew(): void {
    if (!this.draft.name.trim()) {
      this.snack.open('Enter an account name', 'Dismiss', { duration: 3500 });
      return;
    }
    this.saving.set(true);
    this.api.createPersonalAccount(this.year(), this.month(), this.draft).subscribe({
      next: (page) => {
        this.page.set(page);
        this.adding = null;
        this.saving.set(false);
      },
      error: (err) => this.fail(err, 'Could not add the account'),
    });
  }

  openEditor(card: MarketsPersonalAccountCardDto): void {
    this.editor.set(card);
    this.fillEditor(card);
    this.loadPreview(card, card.asOf);
  }

  startAnotherDay(): void {
    const card = this.editor();
    if (!card) {
      return;
    }
    this.asOfDraft = this.defaultAsOf();
    this.showDay(card, this.asOfDraft);
  }

  onAsOfChange(): void {
    const card = this.editor();
    if (!card || !this.asOfDraft) {
      return;
    }
    this.showDay(card, this.asOfDraft);
  }

  showHistory(card: MarketsPersonalAccountCardDto, day: MarketsPersonalCaptureDto): void {
    this.asOfDraft = day.asOf;
    this.showDay(card, day.asOf);
  }

  closeEditor(): void {
    this.editor.set(null);
    this.shotFile = null;
    this.clearPreview();
  }

  saveMonth(): void {
    const card = this.editor();
    if (!card) {
      return;
    }
    this.saving.set(true);
    this.api
      .savePersonalMonth(card.id, this.year(), this.month(), {
        balance: this.balanceValue(),
        asOf: this.asOfDraft || null,
        contents: this.contentsDraft,
        payBy: card.side === 'PAYABLE' ? this.payByDraft || null : null,
      })
      .subscribe({
        next: (page) => {
          this.applyPage(page, card.id);
          this.saving.set(false);
          this.snack.open('Day saved. Earlier days stay in history.', 'Dismiss', { duration: 3000 });
        },
        error: (err) => this.fail(err, 'Could not save the month'),
      });
  }

  onShot(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.shotFile = input.files?.[0] ?? null;
  }

  uploadShot(): void {
    const card = this.editor();
    if (!card || !this.shotFile) {
      this.snack.open('Choose a screenshot first', 'Dismiss', { duration: 3500 });
      return;
    }
    this.saving.set(true);
    this.api
      .savePersonalMonth(card.id, this.year(), this.month(), {
        balance: this.balanceValue(),
        asOf: this.asOfDraft || null,
        contents: this.contentsDraft,
        payBy: card.side === 'PAYABLE' ? this.payByDraft || null : null,
      })
      .pipe(switchMap(() => this.api.savePersonalScreenshot(card.id, this.year(), this.month(), this.shotFile!, this.contentsDraft, this.asOfDraft || null)))
      .subscribe({
        next: (page) => {
          this.shotFile = null;
          this.applyPage(page, card.id);
          this.saving.set(false);
          const fresh = this.editor();
          if (fresh) {
            this.loadPreview(fresh, this.asOfDraft || fresh.asOf);
          }
          this.snack.open(
            fresh?.balance == null ? 'Screenshot saved. Enter the balance if it was not read.' : 'Screenshot saved and balance filled',
            'Dismiss',
            { duration: 3500 },
          );
        },
        error: (err) => this.fail(err, 'Could not save the screenshot'),
      });
  }

  archive(card: MarketsPersonalAccountCardDto): void {
    this.saving.set(true);
    this.api.archivePersonalAccount(card.id, this.year(), this.month()).subscribe({
      next: (page) => {
        this.page.set(page);
        this.closeEditor();
        this.saving.set(false);
      },
      error: (err) => this.fail(err, 'Could not remove the account'),
    });
  }

  cardTone(card: MarketsPersonalAccountCardDto): number {
    const key = card.last4 || card.name || String(card.id);
    let hash = 0;
    for (const ch of key) {
      hash = (hash + ch.charCodeAt(0)) % 4;
    }
    return hash;
  }

  kindLabel(kind: string): string {
    switch (kind) {
      case 'BANK':
        return 'Banking';
      case 'BROKERAGE':
        return 'Brokerage';
      case 'RETIREMENT':
        return 'Retirement';
      case 'CASH':
        return 'Cash';
      case 'CREDIT_CARD':
        return 'Credit card';
      case 'LOAN':
        return 'Loan';
      default:
        return 'Other';
    }
  }

  kindsFor(side: PersonalAccountSide): { id: string; label: string }[] {
    if (side === 'PAYABLE') {
      return [
        { id: 'CREDIT_CARD', label: 'Credit card' },
        { id: 'LOAN', label: 'Loan' },
        { id: 'OTHER', label: 'Other payable' },
      ];
    }
    return [
      { id: 'BANK', label: 'Banking' },
      { id: 'BROKERAGE', label: 'Brokerage' },
      { id: 'RETIREMENT', label: 'Retirement' },
      { id: 'CASH', label: 'Cash' },
      { id: 'OTHER', label: 'Other receivable' },
    ];
  }

  printReport(): void {
    const page = this.page();
    if (!page) {
      return;
    }
    const win = window.open('', '_blank', 'noopener,width=900,height=1100');
    if (!win) {
      this.snack.open('Allow pop-ups to open the report', 'Dismiss', { duration: 4000 });
      return;
    }
    win.document.write(this.reportHtml(page));
    win.document.close();
    win.focus();
    win.print();
  }

  downloadReport(): void {
    const page = this.page();
    if (!page) {
      return;
    }
    const blob = new Blob([page.report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `personal-accounts-${page.year}-${String(page.month).padStart(2, '0')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private applyPage(page: MarketsPersonalMonthPageDto, id: number): void {
    this.page.set(page);
    const fresh = [...page.receivables, ...page.payables].find((row) => row.id === id) ?? null;
    this.editor.set(fresh);
    if (fresh) {
      this.fillEditor(fresh);
    }
  }

  private fillEditor(card: MarketsPersonalAccountCardDto): void {
    this.balanceDraft = card.balance;
    this.asOfDraft = card.asOf ?? '';
    this.payByDraft = card.payBy ?? '';
    this.contentsDraft = card.contents ?? '';
  }

  private balanceValue(): number | null {
    const raw = this.balanceDraft as unknown;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }

  private fillMissingFromScreenshots(page: MarketsPersonalMonthPageDto): void {
    const missing = [...page.receivables, ...page.payables].filter(
      (card) =>
        card.hasScreenshot &&
        (card.balance == null ||
          (card.side === 'PAYABLE' && (card.payBy == null || !card.institution || !card.last4))),
    );
    this.readNext(missing, 0);
  }

  private readNext(cards: MarketsPersonalAccountCardDto[], index: number): void {
    if (index >= cards.length) {
      return;
    }
    const card = cards[index];
    const key = `${card.id}:${this.year()}:${this.month()}`;
    if (this.readTried.has(key)) {
      this.readNext(cards, index + 1);
      return;
    }
    this.readTried.add(key);
    this.api.readPersonalScreenshot(card.id, this.year(), this.month(), card.asOf).subscribe({
      next: (page) => {
        this.page.set(page);
        const open = this.editor();
        if (open?.id === card.id) {
          this.applyPage(page, card.id);
        }
        const fresh = [...page.receivables, ...page.payables].find((row) => row.id === card.id);
        if (fresh?.balance != null || fresh?.payBy) {
          this.snack.open(`${card.name} details read from the screenshot`, 'Dismiss', { duration: 3500 });
        }
        this.readNext(cards, index + 1);
      },
      error: () => this.readNext(cards, index + 1),
    });
  }

  private showDay(card: MarketsPersonalAccountCardDto, asOf: string): void {
    const day = (card.history ?? []).find((row) => row.asOf === asOf);
    if (day) {
      this.balanceDraft = day.balance;
      this.payByDraft = day.payBy ?? '';
      this.contentsDraft = day.contents ?? '';
      this.loadPreview(card, asOf);
      return;
    }
    this.balanceDraft = null;
    this.payByDraft = '';
    this.contentsDraft = '';
    this.shotFile = null;
    this.clearPreview();
  }

  private defaultAsOf(): string {
    const today = new Date();
    if (today.getFullYear() === this.year() && today.getMonth() + 1 === this.month()) {
      return this.isoDate(today);
    }
    return this.isoDate(new Date(this.year(), this.month(), 0));
  }

  private isoDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  private loadPreview(card: MarketsPersonalAccountCardDto, asOf: string | null): void {
    this.clearPreview();
    const day = (card.history ?? []).find((row) => row.asOf === asOf);
    if (!(day?.hasScreenshot || (!asOf && card.hasScreenshot))) {
      return;
    }
    this.api.personalScreenshotBlob(card.id, this.year(), this.month(), asOf).subscribe({
      next: (blob) => this.previewUrl.set(URL.createObjectURL(blob)),
      error: () => this.previewUrl.set(null),
    });
  }

  private clearPreview(): void {
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
    this.previewUrl.set(null);
  }

  private emptyDraft(side: PersonalAccountSide): MarketsPersonalAccountWriteDto {
    return {
      side,
      kind: side === 'PAYABLE' ? 'CREDIT_CARD' : 'BANK',
      name: '',
      institution: '',
      last4: '',
      notes: '',
    };
  }

  private fail(err: unknown, fallback: string): void {
    this.saving.set(false);
    this.snack.open(formatHttpErrorDetail(err) || fallback, 'Dismiss', { duration: 7000 });
  }

  private reportHtml(page: MarketsPersonalMonthPageDto): string {
    const rows = (cards: MarketsPersonalAccountCardDto[]) =>
      cards
        .map((card) => {
          const tail = card.last4 ? ` ••••${card.last4}` : '';
          const amount = card.balance == null ? 'Not updated' : this.money(card.balance);
          const change = card.change == null ? '—' : this.signed(card.change);
          const due = card.payBy ? `<div>Pay by ${this.escape(card.payBy)}</div>` : '';
          return `<tr><td>${this.escape(card.name)}${tail}<div>${this.escape(card.institution || this.kindLabel(card.kind))}</div>${due}</td><td>${amount}</td><td>${change}</td><td>${card.hasScreenshot ? 'Saved' : '—'}</td></tr>`;
        })
        .join('');
    return `<!DOCTYPE html><html><head><title>Personal accounts ${this.monthLabel()}</title>
      <style>
        body { font-family: Georgia, serif; color: #1c2430; margin: 36px; }
        h1 { font-size: 26px; margin: 0 0 6px; }
        p { color: #475569; }
        .tiles { display: flex; gap: 16px; margin: 18px 0 24px; }
        .tile { border: 1px solid #d6dde6; padding: 12px 14px; min-width: 160px; }
        .tile span { display: block; font-size: 12px; color: #64748b; }
        .tile strong { font-size: 20px; }
        h2 { font-size: 16px; margin: 22px 0 8px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid #e6ebf1; vertical-align: top; }
        td div { color: #64748b; font-size: 12px; }
        th:nth-child(n+2), td:nth-child(n+2) { text-align: right; }
      </style></head><body>
      <h1>Personal accounts</h1>
      <p>${this.monthLabel()} · receivables, payables, and the net picture</p>
      <div class="tiles">
        <div class="tile"><span>Receivables</span><strong>${this.money(page.receivablesTotal)}</strong></div>
        <div class="tile"><span>Payables</span><strong>${this.money(page.payablesTotal)}</strong></div>
        <div class="tile"><span>Net picture</span><strong>${this.money(page.netPicture)}</strong></div>
      </div>
      <h2>Receivables</h2>
      <table><thead><tr><th>Account</th><th>Balance</th><th>Month change</th><th>Screenshot</th></tr></thead><tbody>${rows(page.receivables)}</tbody></table>
      <h2>Payables</h2>
      <table><thead><tr><th>Account</th><th>Balance owed</th><th>Month change</th><th>Screenshot</th></tr></thead><tbody>${rows(page.payables)}</tbody></table>
      </body></html>`;
  }

  private money(value: number): string {
    return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  }

  private signed(value: number): string {
    const amount = this.money(Math.abs(value));
    return value < 0 ? `−${amount}` : `+${amount}`;
  }

  private escape(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
