import { provideHttpClient } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { AuthSession } from '../../auth/auth-session.service';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Sidebar } from './sidebar';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter(routes)],
      imports: [Sidebar],
    }).compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('nav a'), (a: HTMLAnchorElement) =>
        a.getAttribute('href'),
      ),
    ).toEqual([
      '/',
      '/vocabulary',
      '/grammar',
      '/kanji',
      '/flashcards',
      '/kanji-quiz',
      '/daily-practice',
      '/progress',
    ]);
  });
  it('opens the learner lookup in the active workspace', async () => {
    const session = TestBed.inject(AuthSession);
    session.replace({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 60 });
    session.setUser({ userId: 'account', username: 'Learner', role: 'User' });
    const harness = await RouterTestingHarness.create('/vocabulary');
    const root = harness.routeNativeElement!;
    expect(root.querySelector('h1')?.textContent).toContain('Vocabulary Lookup');
    expect(root.querySelector('nav a[aria-current="page"]')?.getAttribute('href')).toBe('/vocabulary');
  });
  it.each([
    ['/kanji', 'Kanji'],
    ['/daily-practice', 'Daily Practice'],
    ['/progress', 'Progress'],
  ])('opens %s with its own active link', async (url, feature) => {
    const session = TestBed.inject(AuthSession);
    session.replace({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 60 });
    session.setUser({ userId: 'account', username: 'Learner', role: 'User' });
    const harness = await RouterTestingHarness.create(url);
    const root = harness.routeNativeElement!;
    expect(root.querySelector('main')?.textContent).toContain(feature);
    expect(root.querySelector('h1')?.textContent).toContain('Feature under development');
    expect(root.querySelector('nav a[aria-current="page"]')?.getAttribute('href')).toBe(url);
    expect(root.querySelector('main a')?.getAttribute('href')).toBe('/');
  });
});
