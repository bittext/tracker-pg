import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, Input, OnChanges, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RobinhoodBrokerCloseDto } from '../../../models/finance.models';
import { RhPredictCloseDto } from '../../../models/rh-predict.models';
import { RhPredictApiService } from '../../../services/rh-predict-api.service';
import { RhAccountPipe } from '../../../util/robinhood-account.pipe';
import {
  BucketRow,
  ClassRow,
  Concentration,
  DiagTrade,
  Insight,
  MonthRow,
  OPTION_EDGES,
  PredictDetail,
  STOCK_EDGES,
  SymbolRow,
  concentration,
  fromBrokerCloses,
  fromPredictCloses,
  insights,
  monthRows,
  predictDetail,
  sizeBuckets,
  summaryByClass,
  symbolRows,
} from './rh-trade-diagnostics.util';

/** Where the money was made and lost: by kind of trade, size, name, month and prediction-market odds. */
@Component({
  selector: 'app-rh-trade-diagnostics',
  standalone: true,
  imports: [CommonModule, FormsModule, MatFormFieldModule, MatSelectModule, CurrencyPipe, DecimalPipe, RhAccountPipe],
  templateUrl: './rh-trade-diagnostics.component.html',
  styleUrl: './rh-trade-diagnostics.component.scss',
})
export class RhTradeDiagnosticsComponent implements OnInit, OnChanges {
  private readonly predictApi = inject(RhPredictApiService);
  private readonly destroyRef = inject(DestroyRef);

  @Input() closes: RobinhoodBrokerCloseDto[] = [];
  @Input() year = new Date().getFullYear();

  /** Account suffix, or '' for every account. */
  account = '';
  accounts: string[] = [];
  predictState: 'loading' | 'ready' | 'unavailable' = 'loading';

  classes: ClassRow[] = [];
  insightList: Insight[] = [];
  stockConc: Concentration | null = null;
  optionConc: Concentration | null = null;
  stockBuckets: BucketRow[] = [];
  optionBuckets: BucketRow[] = [];
  symbols: SymbolRow[] = [];
  months: MonthRow[] = [];
  predict: PredictDetail | null = null;
  maxMonth = 1;
  empty = true;

  private predictCloses: RhPredictCloseDto[] = [];

  ngOnInit(): void {
    this.predictApi
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (desk) => {
          this.predictCloses = desk.closes ?? [];
          this.predictState = 'ready';
          this.recompute();
        },
        error: () => {
          this.predictState = 'unavailable';
          this.recompute();
        },
      });
  }

  ngOnChanges(): void {
    this.recompute();
  }

  onAccount(): void {
    this.recompute();
  }

  worstSymbols(): SymbolRow[] {
    return this.symbols.slice(0, 8);
  }

  bestSymbols(): SymbolRow[] {
    return [...this.symbols]
      .filter((s) => s.net > 0)
      .sort((a, b) => b.net - a.net)
      .slice(0, 5);
  }

  barWidth(v: number): number {
    return (Math.abs(v) / this.maxMonth) * 100;
  }

  tone(v: number | null): string {
    return v === null ? '' : v > 0.5 ? 'pos' : v < -0.5 ? 'neg' : '';
  }

  private recompute(): void {
    const year = String(this.year);
    const all: DiagTrade[] = [
      ...fromBrokerCloses(this.closes ?? []),
      ...(this.predictState === 'ready' ? fromPredictCloses(this.predictCloses) : []),
    ].filter((t) => t.month.startsWith(year));
    this.accounts = [...new Set(all.map((t) => t.accountSuffix).filter((s): s is string => !!s))].sort();
    if (this.account && !this.accounts.includes(this.account)) {
      this.account = '';
    }
    const trades = this.account ? all.filter((t) => t.accountSuffix === this.account) : all;
    this.empty = trades.length === 0;

    const stocks = trades.filter((t) => t.cls === 'stock');
    const options = trades.filter((t) => t.cls === 'option');
    this.classes = summaryByClass(trades);
    this.insightList = insights(trades);
    this.stockConc = stocks.length ? concentration(stocks, 5) : null;
    this.optionConc = options.length ? concentration(options, 5) : null;
    this.stockBuckets = stocks.length ? sizeBuckets(stocks, STOCK_EDGES) : [];
    this.optionBuckets = options.length ? sizeBuckets(options, OPTION_EDGES) : [];
    this.symbols = symbolRows(trades.filter((t) => t.cls !== 'predict'));
    this.months = monthRows(trades);
    this.maxMonth = Math.max(1, ...this.months.map((m) => Math.abs(m.total)));
    this.predict = predictDetail(trades);
  }
}
