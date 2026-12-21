import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthSession } from '../../auth/auth-session.service';
import { MainLayout } from './main-layout';

describe('MainLayout', () => {
  let component: MainLayout;
  let fixture: ComponentFixture<MainLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
      imports: [MainLayout],
    }).compileComponents();

    TestBed.inject(AuthSession).replace({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: 60,
    });
    fixture = TestBed.createComponent(MainLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it('toggles navigation while keeping the same scroll container', () => {
    const pane = fixture.nativeElement.querySelector('main');
    expect(fixture.nativeElement.querySelector('aside')).toBeTruthy();
    fixture.nativeElement.querySelector('[aria-label="Toggle sidebar"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-sidebar')).toBeNull();
    expect(fixture.nativeElement.querySelector('main')).toBe(pane);
  });

  it('targets the main pane and hides controls near each destination or on short pages', () => {
    const pane = fixture.nativeElement.querySelector('main');
    let height = 1200;
    Object.defineProperty(pane, 'clientHeight', { value: 400 });
    Object.defineProperty(pane, 'scrollHeight', { get: () => height });
    Object.defineProperty(pane.firstElementChild, 'offsetHeight', { get: () => height });
    pane.scrollTo = vi.fn();
    const update = (position: number) => {
      pane.scrollTop = position;
      pane.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();
      return Array.from(
        fixture.nativeElement.querySelectorAll('button[title]'),
        (button: HTMLButtonElement) => button.title,
      );
    };
    expect(update(0)).toEqual(['Scroll to bottom']);
    fixture.nativeElement.querySelector('[title="Scroll to bottom"]').click();
    expect(pane.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 1200 }));
    expect(update(350)).toEqual(['Scroll to top', 'Scroll to bottom']);
    expect(update(799)).toEqual(['Scroll to top']);
    fixture.nativeElement.querySelector('[title="Scroll to top"]').click();
    expect(pane.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    height = 410;
    expect(update(0)).toEqual([]);
  });
});
