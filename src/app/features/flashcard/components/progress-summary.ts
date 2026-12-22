import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { LearningStatistics } from '../models/learning.model';

@Component({
  selector: 'app-progress-summary',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    progress {
      display: block;
      appearance: none;
      width: 100%;
      height: 0.625rem;
      margin-top: 0.5rem;
      border: 0;
      border-radius: 1rem;
      overflow: hidden;
    }
    progress::-webkit-progress-bar {
      background: transparent;
    }
    progress::-webkit-progress-value {
      background: currentColor;
      border-radius: inherit;
    }
    progress::-moz-progress-bar {
      background: currentColor;
      border-radius: inherit;
    }
  `,
  template: `@let s = statistics();
    <div class="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div class="grid gap-5 sm:grid-cols-2">
        <div>
          <p
            class="flex flex-wrap items-baseline justify-between gap-1 text-sm font-semibold text-gray-700"
          >
            Studied
            <span class="text-lg font-bold tabular-nums text-indigo-700"
              >{{ s.studiedPercentage | number: '1.0-2' }}%</span
            >
          </p>
          <progress
            class="bg-indigo-100 text-indigo-600"
            max="100"
            [value]="s.studiedPercentage"
            aria-label="Studied percentage"
          ></progress>
        </div>
        <div>
          <p
            class="flex flex-wrap items-baseline justify-between gap-1 text-sm font-semibold text-gray-700"
          >
            Mastered
            <span class="text-lg font-bold tabular-nums text-emerald-700"
              >{{ s.masteryPercentage | number: '1.0-2' }}%</span
            >
          </p>
          <progress
            class="bg-emerald-100 text-emerald-600"
            max="100"
            [value]="s.masteryPercentage"
            aria-label="Mastery percentage"
          ></progress>
        </div>
      </div>
      <dl class="mt-5 grid grid-cols-2 gap-2 text-sm font-medium sm:grid-cols-4 sm:gap-3">
        <div class="rounded-xl bg-slate-50 p-2 text-slate-800 sm:p-3">
          <dt>New</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums wrap-anywhere sm:text-2xl">
            {{ s.newCount }}
          </dd>
        </div>
        <div class="rounded-xl bg-indigo-50 p-2 text-indigo-800 sm:p-3">
          <dt>Learning</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums wrap-anywhere sm:text-2xl">
            {{ s.learningCount }}
          </dd>
        </div>
        <div class="rounded-xl bg-amber-50 p-2 text-amber-800 sm:p-3">
          <dt>Review</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums wrap-anywhere sm:text-2xl">
            {{ s.reviewCount }}
          </dd>
        </div>
        <div class="rounded-xl bg-emerald-50 p-2 text-emerald-800 sm:p-3">
          <dt>Mastered</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums wrap-anywhere sm:text-2xl">
            {{ s.masteredCount }}
          </dd>
        </div>
      </dl>
      <p class="mt-4 text-sm leading-6 text-gray-600">
        {{ s.dueCount }} due · {{ s.studiedCount }} studied of
        {{ s.totalVocabularyCount }} vocabulary
      </p>
    </div>`,
})
export class ProgressSummary {
  readonly statistics = input.required<LearningStatistics>();
}
