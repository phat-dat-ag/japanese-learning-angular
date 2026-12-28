import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SearchItem, VocabularyQuery } from './vocabulary-search.model';

@Component({
  selector: 'app-vocabulary-results',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
      @for (item of items(); track item.id) {
        <li
          class="grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] sm:items-center sm:px-5"
        >
          <div class="min-w-0 wrap-anywhere">
            <h2 lang="ja" class="text-2xl font-semibold text-gray-900">{{ item.word }}</h2>
            @if (item.reading && item.reading !== item.word) {
              <p lang="ja" class="text-indigo-700">{{ item.reading }}</p>
            }
            @if (item.matchedReading) {
              <p class="text-sm text-gray-600">
                Also read <span lang="ja">{{ item.matchedReading }}</span>
              </p>
            }
            <p lang="vi" class="mt-1 text-gray-800">{{ item.meaningVi }}</p>
            @for (part of item.partsOfSpeech; track part.code) {
              <span lang="vi" class="mr-2 text-xs font-medium text-gray-600">{{
                part.nameVi
              }}</span>
            }
          </div>
          <div class="min-w-0 space-y-1.5 text-sm">
            @for (level of item.levels; track level.code) {
              <span
                class="mr-2 inline-block rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-800"
                >{{ level.code }}</span
              >
            }
            @for (lesson of item.lessons; track lesson.lessonId) {
              <p class="wrap-anywhere text-gray-700">
                <span class="font-semibold"
                  >{{ lesson.levelCode }} · Lesson {{ lesson.lessonNumber }}</span
                >
                @if (lesson.matchesFilter && (query().level || query().lessonId)) {
                  <span class="ml-1 text-xs font-semibold text-indigo-700">Matches filter</span>
                }
                <span lang="vi"> — {{ lesson.title }}</span>
              </p>
            }
          </div>
          <a
            [routerLink]="[admin() ? '/admin/vocabulary' : '/flashcards/detail', item.id]"
            [queryParams]="{ ...query(), fromLookup: 1 }"
            [attr.aria-label]="'View details for ' + item.word"
            class="inline-flex min-h-11 items-center justify-center rounded-xl border border-indigo-200 px-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >View details</a
          >
        </li>
      }
    </ul>
  `,
})
export class VocabularyResults {
  readonly items = input.required<readonly SearchItem[]>();
  readonly admin = input.required<boolean>();
  readonly query = input.required<VocabularyQuery>();
}
