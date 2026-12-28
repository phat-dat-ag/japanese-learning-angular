import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { VocabularyList } from './vocabulary-list';

const meta = { timestamp: '2026-09-29T00:00:00Z', traceId: 'trace', correlationId: 'correlation' };
const firstPage = {
  items: [{ id: 42, word: '日本語', partsOfSpeech: [], levels: [], lessons: [] }],
  page: 0,
  size: 20,
  totalElements: 21,
  totalPages: 2,
};
const lesson = { id: 7, lessonNumber: 2, title: 'Greetings', description: 'Lesson description' };
const listUrl = '/api/v1/flashcards/search?page=0&size=20';

describe('Admin vocabulary list', () => {
  let fixture: ComponentFixture<VocabularyList>;
  let http: HttpTestingController;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [VocabularyList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(VocabularyList);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function levels(): void {
    http.expectOne('/api/v1/jlpt-levels').flush({
      success: true,
      data: [
        { code: 'N5', name: 'Beginner' },
        { code: 'N4', name: 'Elementary' },
      ],
      meta,
    });
    fixture.detectChanges();
  }

  function flushList(url = listUrl, data = firstPage): void {
    const request = http.expectOne(url);

    expect(request.request.method).toBe('GET');
    request.flush({ success: true, data, meta });
    fixture.detectChanges();
  }

  function select(id: string, value: string): void {
    const control = element.querySelector<HTMLButtonElement>('#' + id)!;

    control.click();
    fixture.detectChanges();
    const options = element.querySelectorAll<HTMLElement>('#' + id + '-options [role=option]');
    Array.from(options)
      .find((item) => item.textContent.trim().split(' ')[0] === value)!
      .click();
    fixture.detectChanges();
  }

  function button(text: string): HTMLButtonElement {
    const result = Array.from(element.querySelectorAll('button')).find(
      (item) => item.textContent?.trim() === text,
    );

    expect(result).toBeDefined();
    return result!;
  }

  it('searches N4 lesson 1 by ID 26 and preserves a submitted keyword', () => {
    levels();
    flushList();
    const input = element.querySelector<HTMLInputElement>('#lookup-keyword')!;
    input.value = '学校';
    input.dispatchEvent(new Event('input'));
    button('Search').click();
    fixture.detectChanges();
    const keyword = encodeURIComponent('学校');
    const path = '/api/v1/flashcards/search?keyword=' + keyword;
    flushList(path + '&page=0&size=20');
    select('vocabulary-level', 'N4');
    http.expectOne('/api/v1/lessons?level=n4').flush({
      success: true,
      data: [{ ...lesson, id: 26, lessonNumber: 1 }],
      meta,
    });
    flushList(path + '&level=N4&page=0&size=20');
    select('vocabulary-lesson', 'Lesson');
    flushList(path + '&lessonId=26&level=N4&page=0&size=20');
  });

  it('shows loading then real words, IDs, totals, and accessible management links', () => {
    expect(element.textContent).toContain('Loading vocabulary');
    expect(element.querySelector('[aria-busy]')?.getAttribute('aria-busy')).toBe('true');
    expect(element.querySelector<HTMLButtonElement>('#vocabulary-lesson')?.disabled).toBe(true);

    levels();
    flushList();

    expect(element.textContent).toContain('日本語');
    expect(element.textContent).toContain('Vocabulary ID 42');
    expect(element.textContent).toContain('21 entries');
    expect(element.textContent).toContain('Page 1 of 2');

    expect(element.querySelector('a[href="/admin/vocabulary/import"]')?.textContent).toContain(
      'Import vocabulary file',
    );

    const link = element.querySelector('section a');

    expect(link?.getAttribute('href')).toBe('/admin/vocabulary/42');
    expect(link?.getAttribute('aria-label')).toContain('日本語');
    expect(element.querySelector('[aria-busy]')?.getAttribute('aria-busy')).toBe('false');
    expect(button('Previous').disabled).toBe(true);
    expect(button('Next').disabled).toBe(false);

    http.expectNone('/api/v1/flashcards/42');
  });

  it('renders an empty collection without errors or a fictional page count', () => {
    levels();
    flushList(listUrl, { ...firstPage, items: [], totalElements: 0, totalPages: 0 });

    expect(element.textContent).toContain('No vocabulary found');
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector('[aria-label="Vocabulary pagination"]')).toBeNull();
  });

  it('hides backend diagnostics and retries the current request', () => {
    levels();

    http.expectOne(listUrl).flush(
      {
        success: false,
        error: { code: 'INTERNAL', message: 'private diagnostic', details: [] },
        meta,
      },
      { status: 500, statusText: 'Server Error' },
    );

    fixture.detectChanges();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Unable to load vocabulary',
    );
    expect(element.textContent).not.toContain('private diagnostic');
    button('Try again').click();

    fixture.detectChanges();

    expect(element.textContent).toContain('Loading vocabulary');
    flushList();
  });

  it('rejects malformed vocabulary payloads through the shared API validation', () => {
    levels();
    http.expectOne(listUrl).flush({
      success: true,
      data: { ...firstPage, items: [{ id: 0, word: 'Invalid', partsOfSpeech: [], levels: [], lessons: [] }] },
      meta,
    });

    fixture.detectChanges();

    expect(element.textContent).toContain('Unable to load vocabulary');
    expect(element.querySelector('section a')).toBeNull();
  });

  it('uses backend pagination, disables boundaries, and retries the failed page', () => {
    levels();
    flushList();
    button('Next').click();

    fixture.detectChanges();

    expect(element.querySelector('section a')).toBeNull();
    http
      .expectOne('/api/v1/flashcards/search?page=1&size=20')
      .flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    button('Try again').click();

    flushList('/api/v1/flashcards/search?page=1&size=20', { ...firstPage, page: 1 });
    expect(element.textContent).toContain('Page 2 of 2');
    expect(button('Next').disabled).toBe(true);

    button('Next').click();

    http.expectNone(() => true);

    button('Previous').click();

    flushList();
  });

  it('maps level and lesson filters, resets pages, and clears incompatible lessons', () => {
    levels();
    flushList();

    button('Next').click();

    flushList('/api/v1/flashcards/search?page=1&size=20', { ...firstPage, page: 1 });
    select('vocabulary-level', 'N5');
    expect(element.querySelector<HTMLButtonElement>('#vocabulary-lesson')?.disabled).toBe(true);
    http.expectOne('/api/v1/lessons?level=n5').flush({ success: true, data: [lesson], meta });
    flushList('/api/v1/flashcards/search?level=N5&page=0&size=20');
    const trigger = element.querySelector<HTMLButtonElement>('#vocabulary-lesson')!;
    const press = (key: string) => {
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key }));
      fixture.detectChanges();
    };
    trigger.click();
    press('ArrowDown');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('vocabulary-lesson-option-1');
    press('Escape');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.value).toBe('');
    trigger.click();
    press('End');
    press('Enter');
    expect(trigger.value).toBe('7');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    flushList('/api/v1/flashcards/search?lessonId=7&level=N5&page=0&size=20');

    button('Next').click();

    flushList('/api/v1/flashcards/search?lessonId=7&level=N5&page=1&size=20', { ...firstPage, page: 1 });
    select('vocabulary-level', 'N4');
    expect(element.querySelector<HTMLButtonElement>('#vocabulary-lesson')?.value).toBe('');
    expect(element.textContent).not.toContain('Greetings');
    http.expectOne('/api/v1/lessons?level=n4').flush({ success: true, data: [], meta });
    flushList('/api/v1/flashcards/search?level=N4&page=0&size=20');
    expect(element.textContent).toContain('No lessons available for this level');

    button('Clear filters').click();

    flushList();
    expect(element.querySelector<HTMLButtonElement>('#vocabulary-level')?.value).toBe('');
  });

  it('resets pagination when page size changes and preserves selected filters', () => {
    levels();
    flushList();
    select('vocabulary-level', 'N5');
    http.expectOne('/api/v1/lessons?level=n5').flush({ success: true, data: [lesson], meta });
    flushList('/api/v1/flashcards/search?level=N5&page=0&size=20');

    button('Next').click();

    flushList('/api/v1/flashcards/search?level=N5&page=1&size=20', { ...firstPage, page: 1 });
    select('vocabulary-size', '50');
    flushList('/api/v1/flashcards/search?level=N5&page=0&size=50', {
      ...firstPage,
      size: 50,
      totalPages: 1,
    });

    expect(button('Next').disabled).toBe(true);
  });

  it('cancels stale list and lesson requests when filters change', () => {
    levels();

    const initial = http.expectOne(listUrl);

    select('vocabulary-level', 'N5');
    expect(initial.cancelled).toBe(true);

    const oldList = http.expectOne('/api/v1/flashcards/search?level=N5&page=0&size=20');
    const oldLessons = http.expectOne('/api/v1/lessons?level=n5');

    select('vocabulary-level', 'N4');
    expect(oldList.cancelled).toBe(true);
    expect(oldLessons.cancelled).toBe(true);

    http.expectOne('/api/v1/lessons?level=n4').flush({ success: true, data: [], meta });

    flushList('/api/v1/flashcards/search?level=N4&page=0&size=20');
  });

  it('keeps vocabulary usable if levels fail and allows retry', () => {
    http.expectOne('/api/v1/jlpt-levels').flush(null, { status: 500, statusText: 'Server Error' });

    flushList();

    expect(element.textContent).toContain('日本語');
    expect(element.textContent).toContain('Unable to load levels');

    button('Retry levels').click();
    levels();
    http.expectNone(() => true);
  });

  it('allows lesson retry without refetching the vocabulary list', () => {
    levels();
    flushList();
    select('vocabulary-level', 'N5');

    http
      .expectOne('/api/v1/lessons?level=n5')
      .flush(null, { status: 500, statusText: 'Server Error' });
    flushList('/api/v1/flashcards/search?level=N5&page=0&size=20');

    expect(element.textContent).toContain('Unable to load lessons');

    button('Retry lessons').click();
    http.expectOne('/api/v1/lessons?level=n5').flush({ success: true, data: [lesson], meta });
    fixture.detectChanges();
    expect(element.textContent).toContain('Greetings');
    http.expectNone(() => true);
  });

  it('offers a first-page recovery if the collection shrinks past the current page', () => {
    levels();
    flushList();
    button('Next').click();

    flushList('/api/v1/flashcards/search?page=1&size=20', {
      ...firstPage,
      page: 1,
      items: [],
      totalElements: 0,
      totalPages: 0,
    });

    expect(element.textContent).not.toContain('Page 2 of 0');
    expect(element.textContent).toContain('This page is no longer available');
    button('Return to first page').click();

    flushList(listUrl, { ...firstPage, items: [], totalElements: 0, totalPages: 0 });
  });
  it('cancels pending requests when destroyed', () => {
    const levelRequest = http.expectOne('/api/v1/jlpt-levels');
    const listRequest = http.expectOne(listUrl);

    fixture.destroy();

    expect(levelRequest.cancelled).toBe(true);
    expect(listRequest.cancelled).toBe(true);
  });
});
