import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-bookmark-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button
    type="button"
    [attr.aria-pressed]="bookmarked()"
    [attr.aria-label]="label()"
    [attr.title]="label()"
    [disabled]="busy()"
    (click)="changed.emit(!bookmarked())"
    class="grid size-11 place-items-center rounded-lg text-gray-500 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700"
  >
    <svg
      aria-hidden="true"
      class="size-5"
      viewBox="0 0 24 24"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linejoin="round"
      [attr.fill]="bookmarked() ? 'currentColor' : 'none'"
    >
      <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5Z" />
    </svg>
  </button>`,
})
export class BookmarkButton {
  readonly vocabularyId = input.required<number>();
  readonly bookmarked = input.required<boolean>();
  readonly word = input.required<string>();
  readonly label = computed(() =>
    this.bookmarked() ? 'Remove bookmark for ' + this.word() : 'Bookmark ' + this.word(),
  );
  readonly busy = input(false);
  readonly changed = output<boolean>();
}
