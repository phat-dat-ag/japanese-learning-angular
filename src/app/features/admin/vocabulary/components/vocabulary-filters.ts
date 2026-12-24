import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FlashcardLesson } from '../../../flashcard/models/flashcard-lesson.model';
import { JlptLevel } from '../../../flashcard/models/jlpt-level.model';
import { LoadState, VocabularyQuery } from '../models/vocabulary.model';
import { Select } from '../../../../shared/select/select';

@Component({
  selector: 'app-vocabulary-filters',
  imports: [Select],
  templateUrl: './vocabulary-filters.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VocabularyFilters {
  readonly query = input.required<VocabularyQuery>();
  readonly levelState = input.required<LoadState<readonly JlptLevel[]>>();
  readonly lessonState = input.required<LoadState<readonly FlashcardLesson[]>>();
  readonly pageSizes = input.required<readonly number[]>();
  readonly levelChanged = output<string>();
  readonly lessonChanged = output<string>();
  readonly sizeChanged = output<string>();
  readonly filtersCleared = output<void>();
  readonly levelsRetried = output<void>();
  readonly lessonsRetried = output<void>();

  protected readonly levelOptions = computed(() => {
    const state = this.levelState();
    return [
      { value: '', label: 'All levels' },
      ...(state.status === 'loaded' ? state.data : []).map((item) => ({
        value: item.code,
        label: item.code + ' · ' + item.name,
      })),
    ];
  });
  protected readonly lessonOptions = computed(() => {
    const state = this.lessonState();
    return [
      { value: '', label: 'All lessons' },
      ...(state.status === 'loaded' ? state.data : []).map((item) => ({
        value: String(item.id),
        label: 'Lesson ' + item.lessonNumber + ' · ' + item.title,
      })),
    ];
  });
  protected readonly sizeOptions = computed(() =>
    this.pageSizes().map((size) => ({ value: String(size), label: String(size) })),
  );
}
