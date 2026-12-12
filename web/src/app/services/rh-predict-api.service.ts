import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  Btc15DeskDto,
  Btc15StreakDeskDto,
  RhPredictCloseDto,
  RhPredictDailyDto,
  RhPredictDeskDto,
  RhPredictNotesDeskDto,
  RhPredictOddsDto,
} from '../models/rh-predict.models';

@Injectable({ providedIn: 'root' })
export class RhPredictApiService {
  private readonly http = inject(HttpClient);
  private readonly root = '/api/markets/predict';

  load() {
    return this.http.get<RhPredictDeskDto>(this.root);
  }

  /** BTC "price at 5 PM ET" odds. `c` repeats, one per contract, e.g. `above:48000:30`. */
  odds(params: Record<string, string | string[]>) {
    return this.http.get<RhPredictOddsDto>(`${this.root}/odds`, { params });
  }

  daily() {
    return this.http.get<RhPredictDailyDto[]>(`${this.root}/daily`);
  }

  btc15(date: string) {
    return this.quarter15('btc', date);
  }

  eth15(date: string) {
    return this.quarter15('eth', date);
  }

  doge15(date: string) {
    return this.quarter15('doge', date);
  }

  sol15(date: string) {
    return this.quarter15('sol', date);
  }

  quarter15(asset: 'btc' | 'eth' | 'doge' | 'sol', date: string) {
    return this.http.get<Btc15DeskDto>(`${this.root}/${asset}-15`, { params: { date } });
  }

  streaks(series: string, from: string, to: string) {
    return this.http.get<Btc15StreakDeskDto>(`${this.root}/streaks`, { params: { series, from, to } });
  }

  refresh() {
    return this.http.post<RhPredictDeskDto>(`${this.root}/refresh`, {});
  }

  rename(id: number, label: string) {
    return this.http.put<RhPredictCloseDto>(`${this.root}/closes/${id}`, { label });
  }

  setOpenCost(amount: number | null) {
    return this.http.put<RhPredictDeskDto>(`${this.root}/open-cost`, { amount });
  }

  /** Brief notes pinned to single rows of the fresh-start tables, by row key. */
  rowNotes() {
    return this.http.get<Record<string, string>>(`${this.root}/row-notes`);
  }

  /** Saves one row's note; a blank body removes it. Returns every row note. */
  saveRowNote(key: string, body: string) {
    return this.http.put<Record<string, string>>(`${this.root}/row-notes`, { key, body });
  }

  notes() {
    return this.http.get<RhPredictNotesDeskDto>(`${this.root}/notes`);
  }

  addNote(body: string) {
    return this.http.post<RhPredictNotesDeskDto>(`${this.root}/notes`, { body });
  }

  deleteNote(id: number) {
    return this.http.delete<RhPredictNotesDeskDto>(`${this.root}/notes/${id}`);
  }

  noteFeedback() {
    return this.http.post<RhPredictNotesDeskDto>(`${this.root}/notes/feedback`, {});
  }

  clearFeedback() {
    return this.http.delete<RhPredictNotesDeskDto>(`${this.root}/notes/feedback`);
  }
}
