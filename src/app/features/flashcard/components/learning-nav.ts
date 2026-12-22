import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-learning-nav',
  imports: [RouterLink, RouterLinkActive],
  host: { class: 'mx-auto block max-w-6xl px-6 pt-8 pb-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<nav
    aria-label="Flashcard learning"
    class="flex flex-wrap gap-1 rounded-2xl border border-gray-200 bg-white p-1.5 text-sm shadow-sm"
  >
    @for (link of links; track link.path) {
      <a
        [routerLink]="link.path"
        routerLinkActive="font-bold"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
        class="rounded-xl px-3 py-3 font-semibold text-gray-700 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 aria-[current=page]:bg-indigo-600 aria-[current=page]:text-white"
        >{{ link.label }}</a
      >
    }
  </nav>`,
})
export class LearningNav {
  readonly links = [
    { path: '/flashcards', label: 'Dashboard' },
    { path: '/flashcards/review', label: 'Review' },
    { path: '/flashcards/bookmarks', label: 'Bookmarks' },
    { path: '/flashcards/statistics', label: 'Statistics' },
  ];
}
