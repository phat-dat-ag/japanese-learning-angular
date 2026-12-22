import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import { Footer } from '../footer/footer';
import { AuthenticatedLayout } from '../authenticated-layout.directive';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, Header, Sidebar, Footer],
  hostDirectives: [AuthenticatedLayout],
  templateUrl: './main-layout.html',
})
export class MainLayout {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly desktop = this.window?.matchMedia?.('(min-width: 64rem)');
  private readonly pane = viewChild.required<ElementRef<HTMLElement>>('pane');
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  readonly mobile = signal(this.desktop?.matches === false);
  readonly isSidebarOpen = signal(!this.mobile());
  readonly directions = ['top', 'bottom'] as const;
  readonly canScrollUp = signal(false);
  readonly canScrollDown = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const breakpointChanged = (event: MediaQueryListEvent) => {
      this.mobile.set(!event.matches);
      this.isSidebarOpen.set(event.matches);
    };
    this.desktop?.addEventListener('change', breakpointChanged);
    destroyRef.onDestroy(() => this.desktop?.removeEventListener('change', breakpointChanged));

    const router = inject(Router);
    afterNextRender(() => {
      router.events.pipe(takeUntilDestroyed(destroyRef)).subscribe((event) => {
        if (event instanceof NavigationEnd) {
          if (this.mobile()) this.isSidebarOpen.set(false);
          this.pane().nativeElement.scrollTop = 0;
          this.updateControls();
        }
      });

      const pane = this.pane().nativeElement;
      const observer =
        typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(this.updateControls);
      observer?.observe(pane);
      observer?.observe(this.content().nativeElement);
      pane.addEventListener('scroll', this.updateControls, { passive: true });
      destroyRef.onDestroy(() => {
        observer?.disconnect();
        pane.removeEventListener('scroll', this.updateControls);
      });
    });
  }

  private readonly updateControls = () => {
    const pane = this.pane().nativeElement;
    // Measure the content separately so the clearance below it cannot keep controls visible.
    const overflow = this.content().nativeElement.offsetHeight - pane.clientHeight;
    const threshold = 24;
    const longPage = pane.clientHeight > 0 && overflow > threshold * 2;
    this.canScrollUp.set(longPage && pane.scrollTop > threshold);
    this.canScrollDown.set(
      longPage && pane.scrollHeight - pane.clientHeight - pane.scrollTop > threshold,
    );
  };

  scrollTo(direction: 'top' | 'bottom') {
    const pane = this.pane().nativeElement;
    pane.scrollTo({
      top: direction === 'top' ? 0 : pane.scrollHeight,
      behavior: this.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }

  toggleSidebar() {
    this.isSidebarOpen.update((isOpen) => !isOpen);
  }
}
