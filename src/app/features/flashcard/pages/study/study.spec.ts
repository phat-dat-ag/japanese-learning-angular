import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { FlashcardLearningService } from '../../services/flashcard-learning.service';
import { learningSuccess, statisticsFixture, unseenProgress } from '../../testing/learning.fixture';

import { Study } from './study';

const url = '/api/v1/lessons?level=n5';
const cardsUrl = '/api/v1/flashcards?lesson=1&level=N5&page=0&size=20&includeLearning=true';
const emptyPage = { flashcardItems: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };
const meta = { timestamp: '2026-09-14T09:51:32Z', traceId: 'trace', correlationId: 'correlation' };
const lesson = {
  id: 1,
  lessonNumber: 1,
  title: 'Backend lesson',
  description: 'Backend description',
};

describe('Study lesson metadata', () => {
  let fixture: ComponentFixture<Study>;
  let http: HttpTestingController;
  let element: HTMLElement;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    params = new BehaviorSubject(convertToParamMap({ level: 'n5', lessonId: '1' }));
    await TestBed.configureTestingModule({
      imports: [Study],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: params } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(FlashcardLearningService), 'statistics').mockReturnValue(
      of({ success: true as const, data: statisticsFixture, meta }),
    );
    fixture = TestBed.createComponent(Study);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('uses backend metadata and shows an empty state without fake flashcards or progress', () => {
    expect(element.textContent).toContain('Loading lesson');
    http.expectOne(url).flush({ success: true, data: [lesson], meta });
    http.expectOne(cardsUrl).flush({ success: true, data: emptyPage, meta });
    fixture.detectChanges();
    expect(element.querySelector('h1')?.textContent?.trim()).toBe(lesson.title);
    expect(element.textContent).toContain(lesson.description);
    expect(element.textContent).toContain('N5 / Lesson 1');
    expect(element.textContent).toContain('No flashcards available');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/flashcards/n5');
    expect(element.textContent).not.toContain('1 / 0');
    expect(element.querySelector('app-flashcard')).toBeNull();
  });

  it('handles lessons absent from the backend', () => {
    http.expectOne(url).flush({ success: true, data: [], meta });
    fixture.detectChanges();
    expect(element.textContent).toContain('Lesson not found');
  });

  it('handles failures and retries', () => {
    http.expectOne(url).flush('private diagnostic', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(element.textContent).toContain('Unable to load lesson');
    expect(element.textContent).not.toContain('private diagnostic');
    element.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne(url).flush({ success: true, data: [lesson], meta });
    http.expectOne(cardsUrl).flush({ success: true, data: emptyPage, meta });
    fixture.detectChanges();
    expect(element.querySelector('h1')?.textContent?.trim()).toBe(lesson.title);
  });

  it('cancels stale requests and updates on navigation to another lesson', () => {
    const previous = http.expectOne(url);
    params.next(convertToParamMap({ level: 'n4', lessonId: '2' }));
    expect(previous.cancelled).toBe(true);
    http.expectOne('/api/v1/lessons?level=n4').flush({
      success: true,
      data: [{ ...lesson, id: 2, title: 'Second lesson' }],
      meta,
    });
    fixture.detectChanges();
    http
      .expectOne('/api/v1/flashcards?lesson=1&level=N4&page=0&size=20&includeLearning=true')
      .flush({ success: true, data: emptyPage, meta });
    fixture.detectChanges();
    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Second lesson');
  });

  it('rejects invalid route parameters without fetching', () => {
    const previous = http.expectOne(url);
    params.next(convertToParamMap({ level: 'n5', lessonId: 'old-mock-id' }));
    expect(previous.cancelled).toBe(true);
    fixture.detectChanges();
    expect(element.textContent).toContain('Lesson not found');
    http.expectNone(url);
  });
  it('renders word links and paginates without reloading lesson metadata', () => {
    http.expectOne(url).flush({ success: true, data: [lesson], meta });
    const request = http.expectOne(cardsUrl);
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      data: {
        flashcardItems: [{ progress: unseenProgress, bookmarked: false, id: 7, word: '会社' }],
        page: 0,
        size: 20,
        totalElements: 21,
        totalPages: 2,
      },
      meta,
    });
    fixture.detectChanges();
    expect(element.querySelector('li a')?.getAttribute('href')).toBe(
      '/flashcards/detail/7?lesson=1&lessonId=1&level=n5',
    );
    expect(element.textContent).toContain('会社');
    expect(element.textContent).toContain('Page 1 of 2');
    const buttons = element.querySelectorAll<HTMLButtonElement>('nav button');
    expect(buttons[0].disabled).toBe(true);
    buttons[1].click();
    http
      .expectOne('/api/v1/flashcards?lesson=1&level=N5&page=1&size=20&includeLearning=true')
      .flush({
        success: true,
        data: {
          flashcardItems: [{ progress: unseenProgress, bookmarked: false, id: 8, word: '学校' }],
          page: 1,
          size: 20,
          totalElements: 21,
          totalPages: 2,
        },
        meta,
      });
    fixture.detectChanges();
    expect(element.textContent).toContain('学校');
    expect(element.textContent).not.toContain('会社');
    expect(element.textContent).toContain('Page 2 of 2');
    expect(element.querySelectorAll<HTMLButtonElement>('nav button')[1].disabled).toBe(true);
    element.querySelectorAll<HTMLButtonElement>('nav button')[0].click();
    http.expectOne(cardsUrl).flush({ success: true, data: emptyPage, meta });
  });

  it('keeps the confirmed bookmark and progress until a write succeeds', async () => {
    http.expectOne(url).flush(learningSuccess([lesson]));
    http.expectOne(cardsUrl).flush(
      learningSuccess({
        ...emptyPage,
        totalElements: 2,
        totalPages: 1,
        flashcardItems: [
          { id: 7, word: '??', progress: unseenProgress, bookmarked: false },
          {
            id: 8,
            word: '??',
            progress: { ...unseenProgress, status: 'REVIEW' },
            bookmarked: true,
          },
        ],
      }),
    );
    fixture.detectChanges();
    const buttons = element.querySelectorAll<HTMLButtonElement>('li button');
    expect(buttons).toHaveLength(2);
    const [save, remove] = Array.from(buttons);
    expect(save.closest('a')).toBeNull();
    expect(save.textContent?.trim()).toBe('');
    expect(save.getAttribute('aria-label')).toBe('Bookmark ??');
    expect(save.getAttribute('aria-pressed')).toBe('false');
    expect(save.querySelector('svg')?.getAttribute('fill')).toBe('none');
    expect(remove.getAttribute('aria-label')).toBe('Remove bookmark for ??');
    expect(remove.querySelector('svg')?.getAttribute('fill')).toBe('currentColor');
    save.click();
    save.click();
    fixture.detectChanges();
    expect(save.disabled).toBe(true);
    expect(save.getAttribute('aria-pressed')).toBe('false');
    const endpoint = '/api/v1/flashcards/7/bookmark';
    http
      .expectOne({ method: 'PUT', url: endpoint })
      .flush(learningSuccess({ vocabularyId: 7, bookmarked: true }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(save.getAttribute('aria-pressed')).toBe('true');
    expect(save.title).toBe('Remove bookmark for ??');
    save.click();
    http
      .expectOne({ method: 'DELETE', url: endpoint })
      .flush('private', { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(save.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('[role="alert"]')).toBeTruthy();
    save.click();
    http
      .expectOne({ method: 'DELETE', url: endpoint })
      .flush(learningSuccess({ vocabularyId: 7, bookmarked: false }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(save.getAttribute('aria-pressed')).toBe('false');
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(save.closest('li')?.textContent).toContain('NEW');
    expect(remove.closest('li')?.textContent).toContain('REVIEW');
  });

  it('handles flashcard failures and reloads on retry', () => {
    http.expectOne(url).flush({ success: true, data: [lesson], meta });
    http
      .expectOne(cardsUrl)
      .flush('private diagnostic', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(element.textContent).toContain('Unable to load lesson or flashcards');
    expect(element.textContent).not.toContain('private diagnostic');
    element.querySelector<HTMLButtonElement>('button')!.click();
    http.expectOne(url).flush({ success: true, data: [lesson], meta });
    http.expectOne(cardsUrl).flush({ success: true, data: emptyPage, meta });
    fixture.detectChanges();
    expect(element.textContent).toContain('No flashcards available');
  });

  it('cancels an in-flight flashcard request when the lesson changes', () => {
    http.expectOne(url).flush({ success: true, data: [lesson], meta });
    const previous = http.expectOne(cardsUrl);
    params.next(convertToParamMap({ level: 'n4', lessonId: '2' }));
    expect(previous.cancelled).toBe(true);
    http
      .expectOne('/api/v1/lessons?level=n4')
      .flush({ success: true, data: [{ ...lesson, id: 2 }], meta });
    http
      .expectOne('/api/v1/flashcards?lesson=1&level=N4&page=0&size=20&includeLearning=true')
      .flush({ success: true, data: emptyPage, meta });
    fixture.detectChanges();
    expect(element.textContent).toContain('N4 / Lesson 1');
  });

  it.each([
    { ...emptyPage, flashcardItems: [{ id: 1, word: 42 }] },
    {
      ...emptyPage,
      flashcardItems: [
        { id: 1, word: 'a' },
        { id: 1, word: 'b' },
      ],
    },
    { ...emptyPage, size: 0 },
    { ...emptyPage, page: -1 },
    { ...emptyPage, totalPages: '1' },
    null,
  ])('rejects malformed flashcard pages', (data) => {
    http.expectOne(url).flush({ success: true, data: [lesson], meta });
    http.expectOne(cardsUrl).flush({ success: true, data, meta });
    fixture.detectChanges();
    expect(element.textContent).toContain('Unable to load lesson or flashcards');
  });
});
