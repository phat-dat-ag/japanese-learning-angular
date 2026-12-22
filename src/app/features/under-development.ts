import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-under-development',
  imports: [RouterLink],
  template: `
    <section
      class="mx-auto my-6 max-w-lg rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:my-12 sm:p-10"
    >
      <div
        aria-hidden="true"
        class="mx-auto grid size-16 place-items-center rounded-2xl bg-indigo-50 text-3xl text-indigo-600"
      >
        学
      </div>
      <p class="mt-5 text-sm font-semibold text-indigo-700">{{ feature }}</p>
      <h1 class="mt-2 text-2xl font-bold text-gray-900">Feature under development</h1>
      <p class="mt-3 text-gray-600">
        We’re working on {{ feature }}. It will be available in a future update.
      </p>
      <a
        routerLink="/"
        class="mt-6 inline-block rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >Back to Home</a
      >
    </section>
  `,
})
export class UnderDevelopment {
  readonly feature: string = inject(ActivatedRoute).snapshot.data['feature'];
}
