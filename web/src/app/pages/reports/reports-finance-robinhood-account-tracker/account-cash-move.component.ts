import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, Input, OnChanges, OnInit, SimpleChanges, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RobinhoodCashIoEntryDto } from '../../../models/finance.models';
import { RobinhoodAccountDataService } from '../../../services/robinhood-account-data.service';
import { RobinhoodCashIoApiService } from '../../../services/robinhood-cash-io-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';

type Direction = 'IN' | 'OUT';

function todayCentral(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
}

/**
 * Logs money moved into (input) or out of (output) one account from outside it, so the change log and the
 * weekly and monthly figures separate it from market gains. Saved entries feed the same Cash I/O ledger the
 * Finance page uses.
 */
@Component({
  selector: 'app-account-cash-move',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    CurrencyPipe,
    DatePipe,
  ],
  template: `
    <section class="cm" aria-label="Deposits and withdrawals">
      <button type="button" class="cm__toggle" (click)="open = !open" [attr.aria-expanded]="open">
        <mat-icon>{{ open ? 'expand_less' : 'swap_vert' }}</mat-icon>
        Add deposit or withdrawal
        <span class="muted">
          {{ accountLabel }} ••••{{ suffix }}
        </span>
      </button>

      @if (open) {
        <form class="cm__form" (ngSubmit)="save()" #f="ngForm">
          <div class="cm__dir" role="group" aria-label="Direction">
            <button type="button" [class.cm__dir--on]="direction === 'IN'" (click)="direction = 'IN'">
              <mat-icon>south</mat-icon> Input (money in)
            </button>
            <button type="button" [class.cm__dir--on]="direction === 'OUT'" (click)="direction = 'OUT'">
              <mat-icon>north</mat-icon> Output (money out)
            </button>
          </div>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Date</mat-label>
            <input matInput type="date" name="date" [(ngModel)]="date" required />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Amount (USD)</mat-label>
            <input matInput type="number" name="amount" min="0.01" step="0.01" [(ngModel)]="amount" required />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ direction === 'IN' ? 'From (source)' : 'To (destination)' }}</mat-label>
            <input matInput name="party" list="cm-parties" [(ngModel)]="party" maxlength="120" />
            <datalist id="cm-parties">
              @for (p of parties; track p) {
                <option [value]="p"></option>
              }
            </datalist>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="cm__note">
            <mat-label>Note (optional)</mat-label>
            <input matInput name="note" [(ngModel)]="note" />
          </mat-form-field>
          <div class="cm__actions">
            <button mat-flat-button type="submit" [disabled]="saving || !canSave()">
              @if (saving) {
                <mat-spinner diameter="18" />
              } @else {
                <mat-icon>check</mat-icon>
              }
              Save {{ direction === 'IN' ? 'input' : 'output' }}
            </button>
          </div>
        </form>

        @if (entries.length) {
          <ul class="cm__recent" aria-label="Recent deposits and withdrawals">
            @for (e of entries; track e.id) {
              <li>
                <span class="cm__date">{{ e.activityDate | date: 'MMM d, y' }}</span>
                <span [class.cm__in]="e.direction === 'IN'" [class.cm__out]="e.direction === 'OUT'">
                  {{ e.direction === 'IN' ? '+' : '-' }}{{ e.amount | currency }}
                </span>
                <span class="muted cm__what">
                  {{ e.direction === 'IN' ? 'from' : 'to' }} {{ e.counterparty || 'outside' }}
                  @if (e.note) {
                    · {{ e.note }}
                  }
                </span>
                <button
                  mat-icon-button
                  type="button"
                  (click)="remove(e)"
                  [disabled]="saving"
                  title="Delete this entry"
                  aria-label="Delete this entry"
                >
                  <mat-icon>delete</mat-icon>
                </button>
              </li>
            }
          </ul>
        }
      }
    </section>
  `,
  styles: `
    .cm {
      margin: 0.5rem 0 0.75rem;
      border: 1px solid var(--app-border, rgba(15, 23, 42, 0.12));
      border-radius: 12px;
      background: var(--app-surface, #fff);
    }
    .cm__toggle {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      width: 100%;
      padding: 0.55rem 0.8rem;
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
      text-align: left;
    }
    .cm__form {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 0.6rem;
      padding: 0 0.8rem 0.8rem;
    }
    .cm__dir {
      display: inline-flex;
      width: 100%;
      gap: 0.4rem;
    }
    .cm__dir button {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.3rem 0.8rem;
      border: 1px solid var(--app-border, rgba(15, 23, 42, 0.18));
      border-radius: 999px;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.85rem;
      cursor: pointer;
    }
    .cm__dir button mat-icon {
      font-size: 1rem;
      width: 1rem;
      height: 1rem;
    }
    .cm__dir .cm__dir--on {
      border-color: var(--mat-sys-primary, #1a5f4a);
      background: color-mix(in srgb, var(--mat-sys-primary, #1a5f4a) 12%, transparent);
      font-weight: 600;
    }
    .cm__note {
      flex: 1 1 14rem;
    }
    .cm__actions {
      display: flex;
      align-items: center;
    }
    .cm__recent {
      margin: 0;
      padding: 0 0.8rem 0.6rem;
      list-style: none;
      font-size: 0.85rem;
    }
    .cm__recent li {
      display: grid;
      grid-template-columns: 7rem 7rem 1fr auto;
      align-items: center;
      gap: 0.5rem;
      padding: 0.15rem 0;
      border-top: 1px solid var(--app-border, rgba(15, 23, 42, 0.08));
    }
    .cm__in {
      color: #047857;
      font-variant-numeric: tabular-nums;
    }
    .cm__out {
      color: #b91c1c;
      font-variant-numeric: tabular-nums;
    }
    .cm__what {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
export class AccountCashMoveComponent implements OnInit, OnChanges {
  private readonly cashIo = inject(RobinhoodCashIoApiService);
  private readonly data = inject(RobinhoodAccountDataService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  @Input() suffix = '';
  @Input() accountLabel = '';

  open = false;
  direction: Direction = 'IN';
  date = todayCentral();
  amount: number | null = null;
  party = '';
  note = '';
  saving = false;
  parties: string[] = [];
  entries: RobinhoodCashIoEntryDto[] = [];

  ngOnInit(): void {
    this.cashIo
      .parties()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (p) => (this.parties = p), error: () => (this.parties = []) });
    this.loadRecent();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['suffix'] && !changes['suffix'].firstChange) {
      this.loadRecent();
    }
  }

  canSave(): boolean {
    return !!this.suffix && !!this.date && this.amount != null && this.amount > 0;
  }

  save(): void {
    if (this.saving || !this.canSave()) {
      return;
    }
    this.saving = true;
    this.cashIo
      .create({
        accountSuffix: this.suffix,
        activityDate: this.date,
        direction: this.direction,
        amount: this.amount!,
        note: this.note.trim() || null,
        counterparty: this.party.trim() || null,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          this.snackBar.open(
            `${this.direction === 'IN' ? 'Input' : 'Output'} of $${this.amount!.toFixed(2)} saved to ••••${this.suffix}`,
            'OK',
            { duration: 5000 },
          );
          this.amount = null;
          this.note = '';
          this.loadRecent();
          this.data.notifyChanged();
        },
        error: (err) => {
          this.saving = false;
          this.snackBar.open(formatHttpErrorDetail(err) || 'Could not save', 'Dismiss', { duration: 7000 });
        },
      });
  }

  remove(entry: RobinhoodCashIoEntryDto): void {
    if (this.saving || !confirm(`Delete this ${entry.direction === 'IN' ? 'input' : 'output'} of $${entry.amount}?`)) {
      return;
    }
    this.saving = true;
    this.cashIo.delete(entry.id).subscribe({
      next: () => {
        this.saving = false;
        this.loadRecent();
        this.data.notifyChanged();
      },
      error: (err) => {
        this.saving = false;
        this.snackBar.open(formatHttpErrorDetail(err) || 'Could not delete', 'Dismiss', { duration: 7000 });
      },
    });
  }

  /** The newest entries for this account this year, so a mistake can be deleted. */
  private loadRecent(): void {
    if (!this.suffix) {
      this.entries = [];
      return;
    }
    const wanted = this.suffix;
    this.cashIo
      .ledger(new Date().getFullYear(), null, wanted)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ledger) => {
          if (wanted === this.suffix) {
            this.entries = ledger.entries.slice(0, 6);
          }
        },
        error: () => (this.entries = []),
      });
  }
}
