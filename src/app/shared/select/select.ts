import {
  ChangeDetectorRef,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface SelectOption<T> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
}

let nextId = 0;

@Component({
  selector: 'app-select',
  templateUrl: './select.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => Select), multi: true }],
})
export class Select<T extends string | number | null> implements ControlValueAccessor {
  readonly controlId = input('select-' + ++nextId);
  readonly label = input<string>();
  readonly describedBy = input<string>();
  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly value = input<T>();
  readonly valueChange = output<T>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly busy = input(false, { transform: booleanAttribute });

  private readonly detector = inject(ChangeDetectorRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLUListElement>>('panel');
  private readonly formDisabled = signal(false);
  protected readonly unavailable = computed(() => this.disabled() || this.formDisabled());
  private readonly current = linkedSignal(() => this.value());
  protected readonly selected = computed(() =>
    this.options().find((option) => option.value === this.current()),
  );
  protected readonly open = signal(false);
  private readonly initialIndex = computed(() => {
    const options = this.options();
    const selected = this.selected();
    return selected && !selected.disabled
      ? options.indexOf(selected)
      : options.findIndex((item) => !item.disabled);
  });
  protected readonly active = linkedSignal(() => this.initialIndex());
  private search = '';
  private lastKey = 0;
  private changed: (value: T) => void = () => {};
  private touched: () => void = () => {};

  constructor() {
    effect(() => {
      if (this.unavailable()) this.close();
    });
    inject(DestroyRef).onDestroy(() => this.close());
  }

  writeValue(value: T): void {
    this.current.set(value);
    this.detector.markForCheck();
  }

  registerOnChange(fn: (value: T) => void): void {
    this.changed = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  focus(): void {
    this.trigger().nativeElement.focus();
  }

  protected blur(): void {
    this.close();
    this.touched();
  }

  protected toggle(): void {
    if (this.open()) {
      this.close();
      return;
    }
    if (this.unavailable()) return;
    this.focus();
    this.active.set(this.initialIndex());
    this.open.set(true);
    // The browser top layer keeps the list outside ancestor clipping and stacking contexts.
    this.panel().nativeElement.showPopover?.();
    this.position();
    window.addEventListener('resize', this.position);
    window.addEventListener('scroll', this.position, true);
    document.addEventListener('pointerdown', this.outside, true);
    this.reveal();
  }

  private readonly position = (event?: Event) => {
    if (event?.target === this.panel().nativeElement) return;
    const { top, bottom, left, width } = this.trigger().nativeElement.getBoundingClientRect();
    const panel = this.panel().nativeElement;
    const below = window.innerHeight - bottom;
    const maxHeight = 288;
    const above = below < maxHeight && top > below;
    const panelWidth = Math.min(width, document.documentElement.clientWidth);
    Object.assign(panel.style, {
      width: panelWidth + 'px',
      left: Math.max(0, Math.min(left, document.documentElement.clientWidth - panelWidth)) + 'px',
      top: above ? 'auto' : bottom + 4 + 'px',
      bottom: above ? window.innerHeight - top + 4 + 'px' : 'auto',
      maxHeight: Math.max(0, Math.min(maxHeight, (above ? top : below) - 12)) + 'px',
    });
  };

  private readonly outside = (event: PointerEvent) => {
    const path = event.composedPath();
    if (!path.includes(this.trigger().nativeElement) && !path.includes(this.panel().nativeElement))
      this.close();
  };

  private close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.panel().nativeElement.hidePopover?.();
    this.search = '';
    window.removeEventListener('resize', this.position);
    window.removeEventListener('scroll', this.position, true);
    document.removeEventListener('pointerdown', this.outside, true);
  }

  protected choose(index: number): void {
    const option = this.options()[index];
    if (
      !option ||
      option.disabled ||
      this.unavailable() ||
      this.trigger().nativeElement.matches(':disabled')
    )
      return;
    this.close();
    if (option.value === this.current()) return;
    this.current.set(option.value);
    this.changed(option.value);
    this.valueChange.emit(option.value);
  }

  protected navigate(event: KeyboardEvent): void {
    const key = event.key;
    if (event.ctrlKey || event.metaKey || event.isComposing || this.unavailable()) return;
    const printable = key.length === 1 && key !== ' ';
    if (!this.open()) {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(key) && !printable)
        return;
      event.preventDefault();
      this.toggle();
      if (!printable && key !== 'Home' && key !== 'End') return;
    }
    const last = this.options().length - 1;
    switch (key) {
      case 'Escape':
        this.close();
        event.stopPropagation();
        break;
      case 'Enter':
      case ' ':
        this.choose(this.active());
        break;
      case 'Home':
        this.move(0, 1);
        break;
      case 'End':
        this.move(last, -1);
        break;
      case 'ArrowDown':
        this.move(this.active() + 1, 1);
        break;
      case 'ArrowUp':
        this.move(this.active() - 1, -1);
        break;
      default:
        if (!printable) return;
        this.typeAhead(key.toLocaleLowerCase());
    }
    event.preventDefault();
    this.reveal();
  }

  private move(start: number, step: number): void {
    const options = this.options();
    for (let i = start; i >= 0 && i < options.length; i += step) {
      if (!options[i].disabled) {
        this.active.set(i);
        return;
      }
    }
  }

  private typeAhead(key: string): void {
    const now = Date.now();
    this.search = now - this.lastKey > 700 || this.search === key ? key : this.search + key;
    this.lastKey = now;
    const options = this.options();
    const start = this.active() + (this.search.length === 1 ? 1 : 0);
    for (let i = 0; i < options.length; i++) {
      const index = (Math.max(0, start) + i) % options.length;
      const option = options[index];
      if (!option.disabled && option.label.toLocaleLowerCase().startsWith(this.search)) {
        this.active.set(index);
        return;
      }
    }
  }

  private reveal(): void {
    requestAnimationFrame(() => {
      if (!this.open()) return;
      const panel = this.panel().nativeElement;
      const item = panel.children.item(this.active());
      if (item instanceof HTMLElement) {
        if (item.offsetTop < panel.scrollTop || item.offsetHeight > panel.clientHeight)
          panel.scrollTop = item.offsetTop;
        else if (item.offsetTop + item.offsetHeight > panel.scrollTop + panel.clientHeight)
          panel.scrollTop = item.offsetTop + item.offsetHeight - panel.clientHeight;
      }
    });
  }
}
