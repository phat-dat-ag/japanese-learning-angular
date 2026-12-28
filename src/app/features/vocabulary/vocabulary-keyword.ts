import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';

@Component({
  selector: 'app-vocabulary-keyword',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="submit($event)" role="search">
      <label class="block text-sm font-medium text-gray-700" for="lookup-keyword"
        >Japanese vocabulary</label
      >
      <div class="mt-2 flex flex-wrap gap-2">
        <input
          id="lookup-keyword"
          type="search"
          name="keyword"
          lang="ja"
          autocomplete="off"
          class="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 text-lg focus:outline-2 focus:outline-indigo-600"
          placeholder="学校、がっこう、テレビ"
          [value]="keyword()"
          [attr.aria-invalid]="tooLong()"
          [attr.aria-describedby]="tooLong() ? 'keyword-error' : null"
          (input)="keyword.set($event.target.value)"
          (compositionstart)="composing = true"
          (compositionend)="composing = false"
          (keydown)="enter($event)"
        />
        <button
          type="submit"
          [disabled]="busy() || tooLong()"
          class="min-h-11 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-60"
        >
          Search
        </button>
      </div>
      @if (tooLong()) {
        <p id="keyword-error" class="mt-1 text-sm text-red-700" role="alert">
          Enter at most 100 characters.
        </p>
      }
    </form>
  `,
})
export class VocabularyKeyword {
  readonly keyword = model('');
  readonly busy = input(false);
  readonly search = output<string>();
  protected readonly tooLong = computed(() => Array.from(this.keyword().trim()).length > 100);
  protected composing = false;
  private confirming = false;

  protected enter(event: KeyboardEvent): void {
    if (event.key !== 'Enter') return;
    if (this.composing || event.isComposing || event.keyCode === 229) {
      // Leave Enter to the IME, including engines that end composition before submit.
      this.confirming = true;
      setTimeout(() => (this.confirming = false));
      return;
    }
    this.submit(event);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (!this.composing && !this.confirming && !this.busy() && !this.tooLong()) {
      this.search.emit(this.keyword().trim());
    }
  }
}
