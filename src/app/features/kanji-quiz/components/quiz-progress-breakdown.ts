import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { QuizProgressBucket } from '../models/quiz-progress.model';

@Component({
  selector: 'app-quiz-progress-breakdown',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 class="text-lg font-semibold text-gray-900">{{ title() }}</h3>
    @if (buckets().length) {
      <div
        tabindex="0"
        role="region"
        [attr.aria-label]="title()"
        class="relative mt-3 overflow-x-auto rounded-xl border border-gray-200 focus-visible:outline-2 focus-visible:outline-indigo-600"
      >
        <table
          class="w-full min-w-[42rem] text-right text-sm tabular-nums [&_td]:whitespace-nowrap text-slate-700"
        >
          <caption class="sr-only">
            {{
              title()
            }}
          </caption>
          <thead class="bg-indigo-50 text-indigo-900">
            <tr>
              <th scope="col" class="p-3 text-left">Classification</th>
              <th scope="col" class="p-3">Sessions</th>
              <th scope="col" class="p-3">Answers</th>
              <th scope="col" class="p-3">Correct</th>
              <th scope="col" class="p-3">Incorrect</th>
              <th scope="col" class="p-3">Accuracy</th>
            </tr>
          </thead>
          <tbody>
            @for (
              bucket of buckets();
              track bucket.classification + ':' + bucket.levelId + ':' + bucket.lessonId
            ) {
              <tr class="border-t border-gray-100 even:bg-slate-50 hover:bg-indigo-50">
                <th scope="row" class="min-w-48 p-3 text-left font-medium text-gray-900">
                  {{ label(bucket) }}
                </th>
                <td class="p-3">{{ bucket.completedSessions }}</td>
                <td class="p-3">{{ bucket.answeredCount }}</td>
                <td class="p-3 font-semibold text-emerald-700">{{ bucket.correctCount }}</td>
                <td class="p-3 font-semibold text-rose-700">{{ bucket.incorrectCount }}</td>
                <td class="p-3 font-bold text-indigo-700">
                  {{ bucket.accuracyPercentage | number: '1.2-2' }}%
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <p class="mt-3 text-gray-600">No classifications to display.</p>
    }
  `,
})
export class QuizProgressBreakdownTable {
  readonly title = input.required<string>();
  readonly buckets = input.required<readonly QuizProgressBucket[]>();

  label(bucket: QuizProgressBucket): string {
    if (bucket.classification === 'UNKNOWN') return 'UNKNOWN — classification not captured';
    if (bucket.classification === 'UNASSIGNED')
      return 'UNASSIGNED — captured without an assignment';
    return bucket.lessonId == null
      ? 'Level ID ' + bucket.levelId
      : 'Level ID ' + bucket.levelId + ' / Lesson ID ' + bucket.lessonId;
  }
}
