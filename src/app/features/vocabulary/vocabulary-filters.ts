import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, distinctUntilChanged, map, of, startWith, Subject, switchMap } from 'rxjs';
import { Select } from '../../shared/select/select';
import { JlptLevelService } from '../flashcard/services/jlpt-level.service';
import { LessonService } from '../flashcard/services/lesson.service';
import { VocabularyKeyword } from './vocabulary-keyword';
import { VocabularyQuery } from './vocabulary-search.model';

@Component({
  selector: 'app-lookup-filters',
  imports: [Select, VocabularyKeyword],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5"
      aria-label="Search filters"
    >
      <app-vocabulary-keyword
        [(keyword)]="keyword"
        [busy]="busy() && unchanged()"
        (search)="apply($event)"
      />
      <div class="mt-4 grid gap-4 sm:grid-cols-[1fr_2fr_auto]">
        <div class="min-w-0">
          <label for="lookup-level" class="text-sm font-medium text-gray-700">JLPT level</label>
          <app-select
            controlId="lookup-level"
            class="mt-2"
            [options]="levelOptions()"
            [value]="level()"
            (valueChange)="changeLevel($event)"
            [busy]="levels() === undefined"
            [disabled]="!levels()"
          />
          @if (levels() === null) {
            <button
              type="button"
              class="text-sm text-indigo-700 underline"
              (click)="retryLevels.next()"
            >
              Unable to load levels. Retry
            </button>
          } @else if (!levels()) {
            <span role="status">Loading levels…</span>
          }
        </div>
        <div class="min-w-0">
          <label for="lookup-lesson" class="text-sm font-medium text-gray-700">Lesson</label>
          <app-select
            controlId="lookup-lesson"
            class="mt-2"
            [options]="lessonOptions()"
            [value]="lessonId()"
            (valueChange)="lessonId.set($event)"
            [disabled]="!level() || !lessons()?.length"
            [busy]="lessons() === undefined"
          />
          <div role="status" class="mt-1 text-sm text-gray-600">
            @if (!level()) {
              Select a level to choose a lesson.
            } @else if (lessons() === null) {
              <button type="button" class="text-indigo-700 underline" (click)="retryLessons.next()">
                Unable to load lessons. Retry
              </button>
            } @else if (!lessons()) {
              Loading lessons…
            } @else if (!lessons()?.length) {
              No lessons for this level.
            }
          </div>
        </div>
        <button
          type="button"
          class="min-h-11 self-start rounded-xl px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 sm:mt-7"
          (click)="clear()"
        >
          Clear filters
        </button>
      </div>
    </section>
  `,
})
export class VocabularyFilters {
  readonly query = input.required<VocabularyQuery>();
  readonly busy = input(false);
  readonly submitted = output<VocabularyQuery>();
  private readonly catalogue = inject(JlptLevelService);
  private readonly lessonApi = inject(LessonService);
  protected readonly keyword = linkedSignal(() => this.query().keyword ?? '');
  protected readonly level = linkedSignal(() => this.query().level ?? '');
  protected readonly lessonId = linkedSignal(() => this.query().lessonId ?? 0);
  protected readonly retryLevels = new Subject<void>();
  protected readonly retryLessons = new Subject<void>();
  protected readonly levels = toSignal(
    this.retryLevels.pipe(
      startWith(undefined),
      switchMap(() =>
        this.catalogue.catalogue().pipe(
          catchError(() => of(null)),
          startWith(undefined),
        ),
      ),
    ),
  );
  protected readonly lessons = toSignal(
    toObservable(this.level).pipe(
      distinctUntilChanged(),
      switchMap((level) =>
        !level
          ? of([])
          : this.retryLessons.pipe(
              startWith(undefined),
              switchMap(() =>
                this.lessonApi.getLessons(level).pipe(
                  map((response) => response.data),
                  catchError(() => of(null)),
                  startWith(undefined),
                ),
              ),
            ),
      ),
    ),
  );
  protected readonly levelOptions = computed(() => [
    { value: '', label: 'All levels' },
    ...(this.levels() ?? []).map((l) => ({ value: l.code, label: l.code + ' · ' + l.name })),
  ]);
  protected readonly lessonOptions = computed(() => [
    { value: 0, label: 'All lessons' },
    ...(this.lessons() ?? []).map((l) => ({
      value: l.id,
      label: 'Lesson ' + l.lessonNumber + ' · ' + l.title,
    })),
  ]);

  protected readonly unchanged = computed(() => {
    const applied = this.query();
    return (
      !applied.page &&
      this.keyword().trim() === (applied.keyword ?? '') &&
      this.level() === (applied.level ?? '') &&
      this.lessonId() === (applied.lessonId ?? 0)
    );
  });

  protected changeLevel(level: string): void {
    if (level !== this.level()) this.lessonId.set(0);
    this.level.set(level);
  }

  protected apply(keyword: string): void {
    this.submitted.emit({
      keyword: keyword || undefined,
      level: this.level() || undefined,
      lessonId: this.lessonId() || undefined,
      page: 0,
      size: this.query().size,
    });
  }

  protected clear(): void {
    this.keyword.set('');
    this.changeLevel('');
    this.lessonId.set(0);
    this.apply('');
  }
}
