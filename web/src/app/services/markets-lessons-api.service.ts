import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { MarketsLessonDto, MarketsLessonWriteRequest } from '../models/markets-lessons.models';

@Injectable({ providedIn: 'root' })
export class MarketsLessonsApiService {
  private readonly http = inject(HttpClient);
  private readonly root = '/api/markets/lessons';

  list() {
    return this.http.get<MarketsLessonDto[]>(this.root);
  }

  create(body: MarketsLessonWriteRequest) {
    return this.http.post<MarketsLessonDto>(this.root, body);
  }

  update(id: number, body: MarketsLessonWriteRequest) {
    return this.http.put<MarketsLessonDto>(`${this.root}/${id}`, body);
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.root}/${id}`);
  }
}
