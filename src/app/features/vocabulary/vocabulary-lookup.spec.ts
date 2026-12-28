import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthSession } from '../../core/auth/auth-session.service';
import { routes } from '../../app.routes';
import { isVocabularyPage } from './vocabulary-search.model';

const meta = { timestamp: '2026-12-28', traceId: 'trace', correlationId: 'request' };
const lookup = '/api/v1/flashcards/search?';
const first = lookup + 'page=0&size=20';
const lesson = {
  lessonId: 26,
  lessonNumber: 1,
  title: 'Greetings',
  levelCode: 'N4',
  matchesFilter: true,
};
const item = {
  id: 7,
  word: '学校',
  reading: 'がっこう',
  meaningVi: 'trường học',
  partsOfSpeech: [],
  levels: [{ code: 'N4', name: 'JLPT N4' }],
  lessons: [lesson, { ...lesson, lessonId: 29, lessonNumber: 4, title: 'School' }],
};
const data = { items: [item], page: 0, size: 20, totalElements: 21, totalPages: 2 };
const empty = { items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

describe('Shared vocabulary lookup', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let root: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  async function open(url = '/vocabulary', role = 'User') {
    const session = TestBed.inject(AuthSession);
    session.replace({ accessToken: 'test', refreshToken: 'test', expiresIn: 60 });
    session.setUser({ userId: 'test', username: 'Reader', role });
    harness = await RouterTestingHarness.create(url);
    root = harness.routeNativeElement!;
    http.expectOne('/api/v1/jlpt-levels').flush({
      success: true,
      meta,
      data: [
        { code: 'N5', name: 'Beginner' },
        { code: 'N4', name: 'Elementary' },
      ],
    });
    harness.detectChanges();
  }

  function flush(url: string, page: unknown = data) {
    http.expectOne(url).flush({ success: true, data: page, meta });
    harness.detectChanges();
  }

  function choose(id: string, label: string) {
    root.querySelector<HTMLButtonElement>('#lookup-' + id)!.click();
    harness.detectChanges();
    const options = root.querySelectorAll<HTMLElement>('#lookup-' + id + '-options [role=option]');
    Array.from(options)
      .find((el) => el.textContent.trim().startsWith(label))!
      .click();
    harness.detectChanges();
  }

  async function click(label: string) {
    Array.from(root.querySelectorAll('button'))
      .find((button) => button.textContent.trim() === label)!
      .click();
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it.each([
    ['User', '/vocabulary', '/flashcards/detail/7'],
    ['Admin', '/admin/vocabulary-lookup', '/admin/vocabulary/7'],
  ])('restores %s filters and opens role-specific details', async (role, url, detail) => {
    await open(url + '?keyword=学校&level=N4&lessonId=26&page=1&size=10', role);
    expect(root.textContent).toContain('Searching vocabulary');
    expect(root.querySelectorAll('app-select')).toHaveLength(3);
    flush('/api/v1/lessons?level=n4', [{ id: 26, lessonNumber: 1, title: 'Greetings' }]);
    flush(
      lookup + 'keyword=' + encodeURIComponent('学校') + '&lessonId=26&level=N4&page=1&size=10',
      { ...data, page: 1, size: 10, totalPages: 3 },
    );
    expect(root.querySelector<HTMLInputElement>('#lookup-keyword')!.value).toBe('学校');
    expect(root.textContent).toContain('Greetings');
    expect(root.textContent).toContain('School');
    expect(root.textContent).toContain('trường học');
    expect(root.querySelector('app-vocabulary-results a')?.getAttribute('href')).toContain(
      detail + '?',
    );
    await click('Next');
    flush(
      lookup + 'keyword=' + encodeURIComponent('学校') + '&lessonId=26&level=N4&page=2&size=10',
      { ...data, page: 2, size: 10, totalPages: 3 },
    );
    expect(root.textContent).toContain('Page 3 of 3');
    choose('size', '50');
    await harness.fixture.whenStable();
    flush(
      lookup + 'keyword=' + encodeURIComponent('学校') + '&lessonId=26&level=N4&page=0&size=50',
      { ...data, size: 50, totalPages: 1 },
    );
    await click('Clear filters');
    flush(lookup + 'page=0&size=50', { ...empty, size: 50 });
    expect(root.textContent).toContain('No vocabulary is available');
  });

  it('lets a submitted keyword supersede the initial load', async () => {
    await open();
    const initial = http.expectOne(first);
    const input = root.querySelector<HTMLInputElement>('#lookup-keyword')!;
    input.value = '学';
    input.dispatchEvent(new Event('input'));
    harness.detectChanges();
    await click('Search');
    expect(initial.cancelled).toBe(true);
    flush(lookup + 'keyword=' + encodeURIComponent('学') + '&page=0&size=20');
  });

  it('ignores IME confirmation and submits a literal keyword once on Enter', async () => {
    await open();
    flush(first);
    const input = root.querySelector<HTMLInputElement>('#lookup-keyword')!;
    input.dispatchEvent(new Event('compositionstart'));
    input.value = ' がく%_ ';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }));
    input.dispatchEvent(new Event('compositionend'));
    input.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    http.expectNone((r) => r.url.startsWith(lookup));
    await new Promise((resolve) => setTimeout(resolve, 1));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    await harness.fixture.whenStable();
    flush(lookup + 'keyword=' + encodeURIComponent('がく%_') + '&page=0&size=20', empty);
    expect(root.textContent).toContain('No vocabulary matched');
  });

  it('cancels stale lessons and submits the selected actual ID only for its own level', async () => {
    await open();
    flush(first);
    choose('level', 'N5');
    const stale = http.expectOne('/api/v1/lessons?level=n5');
    choose('level', 'N4');
    expect(stale.cancelled).toBe(true);
    flush('/api/v1/lessons?level=n4', [{ id: 26, lessonNumber: 1, title: 'Greetings' }]);
    choose('lesson', 'Lesson 1');
    await click('Search');
    flush(lookup + 'lessonId=26&level=N4&page=0&size=20');
    choose('level', 'N5');
    flush('/api/v1/lessons?level=n5', []);
    await click('Search');
    flush(lookup + 'level=N5&page=0&size=20', empty);
    expect(root.textContent).toContain('No lessons for this level');
  });

  it('cancels stale pages, retries errors and recovers from out-of-range pages', async () => {
    await open();
    const old = http.expectOne(first);
    await TestBed.inject(Router).navigateByUrl('/vocabulary?page=4');
    expect(old.cancelled).toBe(true);
    const url = lookup + 'page=4&size=20';
    http.expectOne(url).flush({}, { status: 503, statusText: 'Unavailable' });
    harness.detectChanges();
    await click('Try again');
    flush(url, { ...empty, page: 4 });
    await click('Go to first page');
    flush(first);
  });

  it('rejects malformed associations and duplicate identities', () => {
    expect(isVocabularyPage(data)).toBe(true);
    expect(isVocabularyPage({ ...data, items: [item, item] })).toBe(false);
    expect(
      isVocabularyPage({ ...data, items: [{ ...item, lessons: [{ ...lesson, lessonId: 0 }] }] }),
    ).toBe(false);
  });
});
