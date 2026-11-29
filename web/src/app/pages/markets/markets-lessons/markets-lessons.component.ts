import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import { MarketsLessonDto, MarketsLessonWriteRequest } from '../../../models/markets-lessons.models';
import { MarketsLessonsApiService } from '../../../services/markets-lessons-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';

/** Lessons from trading: topic, the question behind it, a summary, takeaways, and an optional full review page. */
@Component({
  selector: 'app-markets-lessons',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    PageHeaderComponent,
  ],
  templateUrl: './markets-lessons.component.html',
  styleUrl: './markets-lessons.component.scss',
})
export class MarketsLessonsComponent implements OnInit {
  private readonly api = inject(MarketsLessonsApiService);
  private readonly snack = inject(MatSnackBar);

  readonly lessons = signal<MarketsLessonDto[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly formOpen = signal(false);
  readonly saving = signal(false);

  editingId: number | null = null;
  topic = '';
  question = '';
  summary = '';
  takeawaysText = '';
  lessonDate = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list().subscribe({
      next: (rows) => {
        this.lessons.set(rows);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(formatHttpErrorDetail(e));
        this.loading.set(false);
      },
    });
  }

  openNew(): void {
    this.editingId = null;
    this.topic = '';
    this.question = '';
    this.summary = '';
    this.takeawaysText = '';
    this.lessonDate = '';
    this.formOpen.set(true);
  }

  openEdit(l: MarketsLessonDto): void {
    this.editingId = l.id;
    this.topic = l.topic;
    this.question = l.question;
    this.summary = l.summary;
    this.takeawaysText = l.takeaways.join('\n');
    this.lessonDate = l.lessonDate;
    this.formOpen.set(true);
  }

  cancel(): void {
    this.formOpen.set(false);
  }

  save(): void {
    if (!this.topic.trim()) {
      this.snack.open('Give the lesson a topic.', 'OK', { duration: 4000 });
      return;
    }
    const body: MarketsLessonWriteRequest = {
      topic: this.topic,
      question: this.question,
      summary: this.summary,
      takeaways: this.takeawaysText.split('\n').map((t) => t.trim()).filter((t) => t),
      lessonDate: this.lessonDate || null,
    };
    this.saving.set(true);
    const call = this.editingId == null ? this.api.create(body) : this.api.update(this.editingId, body);
    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.snack.open(formatHttpErrorDetail(e), 'OK', { duration: 6000 });
      },
    });
  }

  remove(l: MarketsLessonDto): void {
    if (!confirm(`Delete the lesson "${l.topic}"?`)) {
      return;
    }
    this.api.delete(l.id).subscribe({
      next: () => this.load(),
      error: (e) => this.snack.open(formatHttpErrorDetail(e), 'OK', { duration: 6000 }),
    });
  }
}
