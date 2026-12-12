import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RhPredictOddsDto } from '../../../models/rh-predict.models';
import { RhPredictApiService } from '../../../services/rh-predict-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';
import {
  OddsKind,
  OddsRow,
  OddsSettings,
  describeContract,
  edgeCents,
  encodeContract,
  oddsQuery,
  priceError,
  verdictClass,
  verdictLabel,
} from './predict-odds.util';

const STORAGE_KEY = 'predict-odds-v1';
const MAX_ROWS = 12;

interface Saved {
  rows: OddsRow[];
  settings: OddsSettings;
}

/** BTC "price at 5 PM ET" contracts: model odds, edge against the market price, and a capped stake. Read-only. */
@Component({
  selector: 'app-predict-odds-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './predict-odds-panel.component.html',
  styleUrl: './predict-odds-panel.component.scss',
})
export class PredictOddsPanelComponent implements OnInit {
  private readonly api = inject(RhPredictApiService);
  private nextId = 1;

  readonly kinds: { id: OddsKind; label: string }[] = [
    { id: 'above', label: 'Above' },
    { id: 'below', label: 'Below' },
    { id: 'between', label: 'Between' },
  ];

  rows: OddsRow[] = [];
  settings: OddsSettings = { bankroll: null, feeCents: 0, minEdgeCents: 5 };
  result: RhPredictOddsDto | null = null;
  loading = false;
  error: string | null = null;

  readonly describe = describeContract;
  readonly label = verdictLabel;
  readonly verdictClass = verdictClass;
  readonly edge = edgeCents;
  readonly priceError = priceError;

  ngOnInit(): void {
    const saved = readSaved();
    if (saved) {
      this.rows = saved.rows.map((row) => ({ ...row, id: this.nextId++ }));
      this.settings = saved.settings;
    }
    if (!this.rows.length) {
      this.rows = [this.blankRow()];
    }
    if (this.canRun) {
      this.run();
    }
  }

  get readyRows(): number {
    return this.rows.filter((row) => encodeContract(row) != null && !priceError(row)).length;
  }

  get canRun(): boolean {
    return this.readyRows > 0 && !this.rows.some((row) => priceError(row) != null);
  }

  get canAdd(): boolean {
    return this.rows.length < MAX_ROWS;
  }

  addRow(): void {
    if (this.canAdd) {
      this.rows = [...this.rows, this.blankRow()];
    }
  }

  removeRow(id: number): void {
    this.rows = this.rows.filter((row) => row.id !== id);
    if (!this.rows.length) {
      this.rows = [this.blankRow()];
    }
    this.persist();
  }

  run(): void {
    if (!this.canRun || this.loading) {
      return;
    }
    this.persist();
    this.loading = true;
    this.error = null;
    this.api.odds(oddsQuery(this.rows.filter((row) => !priceError(row)), this.settings)).subscribe({
      next: (result) => {
        this.result = result;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.error = formatHttpErrorDetail(err);
      },
    });
  }

  /** Settle time in New York, e.g. "Sat, Dec 12, 5:00 PM ET". */
  get settleLabel(): string {
    const when = this.result ? new Date(this.result.settleTimeEt) : null;
    if (!when || Number.isNaN(when.getTime())) {
      return '';
    }
    const text = when.toLocaleString('en-US', {
      timeZone: 'America/New_York',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${text} ET`;
  }

  trackRow(_: number, row: OddsRow): number {
    return row.id;
  }

  private blankRow(): OddsRow {
    return { id: this.nextId++, kind: 'above', strike: null, low: null, high: null, yes: null };
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows: this.rows, settings: this.settings } satisfies Saved));
    } catch {
      /* ignore quota / private mode */
    }
  }
}

function readSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Saved;
    if (!Array.isArray(parsed?.rows) || !parsed.settings) {
      return null;
    }
    return {
      rows: parsed.rows.slice(0, MAX_ROWS),
      settings: {
        bankroll: parsed.settings.bankroll ?? null,
        feeCents: Number(parsed.settings.feeCents) || 0,
        minEdgeCents: Number(parsed.settings.minEdgeCents) || 5,
      },
    };
  } catch {
    return null;
  }
}
