import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FlashcardPage } from '../models/flashcard-page.model';
import { BookmarkButton } from './bookmark-button';

@Component({
  selector: 'app-vocabulary-card',
  imports: [BookmarkButton, DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block h-full' },
  template: `
    <a
      [routerLink]="['/flashcards', 'detail', card().id]"
      [queryParams]="lessonParams()"
      class="flex h-full flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
    >
      <span lang="ja" class="pr-11 text-2xl font-semibold wrap-anywhere text-gray-900">{{
        card().word
      }}</span>
      @if (due(); as date) {
        <span class="text-sm text-gray-600">Due {{ date | date: 'medium' }}</span>
      }
      <span class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm font-medium text-indigo-600">View details &rarr;</span>
        @if (card().progress) {
          <span class="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">{{
            card().progress?.status
          }}</span>
        }
      </span>
    </a>
    <app-bookmark-button
      class="absolute top-2 right-2"
      [vocabularyId]="card().id"
      [word]="card().word"
      [bookmarked]="confirmed() ?? card().bookmarked ?? false"
      [busy]="busy()"
      (changed)="changed.emit($event)"
    />
  `,
})
export class VocabularyCard {
  readonly card = input.required<FlashcardPage['flashcardItems'][number]>();
  readonly lessonParams = input<{ lesson: number; lessonId: number; level: string }>();
  readonly due = input<string | null>();
  readonly confirmed = input<boolean>();
  readonly busy = input.required<boolean>();
  readonly changed = output<boolean>();
}
