import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthSession } from '../../core/auth/auth-session.service';
import { Home } from './home';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let root: HTMLElement;
  let session: AuthSession;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(AuthSession);
    fixture = TestBed.createComponent(Home);
    root = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('shows learning guidance without requesting educational data', () => {
    TestBed.inject(HttpTestingController).expectNone(() => true);
    expect(root.textContent).toContain('20-minute routine');
    expect(root.textContent).toContain(fixture.componentInstance.tip);
    for (const line of fixture.componentInstance.saying) expect(root.textContent).toContain(line);
    expect(root.querySelector('progress, [role="progressbar"]')).toBeNull();
    const upcoming = root.querySelector(':scope > div > section:last-child')!;
    expect(upcoming.textContent).toContain('Under development');
    expect(upcoming.textContent).toContain('Vocabulary · Kanji · Daily Practice · Progress');
    expect(upcoming.querySelector('a, button')).toBeNull();
  });

  it('personalizes the greeting only for a nonblank session name', () => {
    const heading = () => root.querySelector('h1')?.textContent?.trim();
    expect(heading()).toBe('Welcome to Japanese Learning!');
    session.setUser({ userId: '1', username: '  Aki  ', role: 'User' });
    fixture.detectChanges();
    expect(heading()).toBe('Welcome, Aki!');
    session.setUser({ userId: '1', username: '  ', role: 'User' });
    fixture.detectChanges();
    expect(heading()).toBe('Welcome to Japanese Learning!');
  });

  it('links the welcome action and all three activities to their learner routes', () => {
    expect(root.querySelector('section a')?.getAttribute('href')).toBe('/grammar');
    const cards = root.querySelectorAll('section div.grid a');
    expect(Array.from(cards, (a) => a.getAttribute('href'))).toEqual([
      '/grammar',
      '/flashcards',
      '/kanji-quiz',
    ]);
  });

  it('links each roadmap stage to its grammar filter', () => {
    const links = root.querySelectorAll('ol a');
    expect(Array.from(links, (a) => a.getAttribute('href'))).toEqual(
      ['N5', 'N4', 'N3', 'N2', 'N1'].map((level) => '/grammar?level=' + level),
    );
    expect(Array.from(links, (a) => a.querySelector('h3')?.textContent)).toEqual(
      ['Beginner', 'Elementary', 'Intermediate', 'Upper intermediate', 'Advanced'].map((title) =>
        expect.stringContaining(title),
      ),
    );
  });
});
