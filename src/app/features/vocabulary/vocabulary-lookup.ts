import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { ApiError } from '../../core/api/api-error';
import { Select } from '../../shared/select/select';
import { FlashcardService } from '../flashcard/services/flashcard.service';
import { VocabularyFilters } from './vocabulary-filters';
import { VocabularyResults } from './vocabulary-results';
import { VocabularyQuery } from './vocabulary-search.model';

const sizes = [10, 20, 50, 100];

function parse(params: ParamMap): VocabularyQuery | null {
  const page = Number(params.get('page') ?? 0);
  const size = Number(params.get('size') ?? 20);
  const level = params.get('level')?.trim().toUpperCase() || undefined;
  const lessonId = params.has('lessonId') ? Number(params.get('lessonId')) : undefined;
  const keyword = params.get('keyword')?.trim() || undefined;
  if (
    !Number.isSafeInteger(page) ||
    page < 0 ||
    !sizes.includes(size) ||
    page * size > 2147483647 ||
    (keyword && Array.from(keyword).length > 100) ||
    (lessonId !== undefined && (!level || !Number.isSafeInteger(lessonId) || lessonId <= 0))
  )
    return null;
  return { keyword, level, lessonId, page, size };
}

@Component({
  selector: 'app-vocabulary-lookup',
  imports: [VocabularyFilters, VocabularyResults, Select],
  templateUrl: './vocabulary-lookup.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VocabularyLookup {
  private readonly api = inject(FlashcardService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly admin = this.route.snapshot.data['adminLookup'] === true;
  protected readonly sizeOptions = sizes.map((value) => ({ value, label: String(value) }));
  protected readonly retry = new Subject<void>();
  protected readonly state = toSignal(
    this.route.queryParamMap.pipe(
      map(parse),
      switchMap((query) => {
        if (!query)
          return of({
            status: 'invalid' as const,
            query: { page: 0, size: 20 } as VocabularyQuery,
          });
        return this.retry.pipe(
          startWith(undefined),
          switchMap(() =>
            this.api.searchVocabulary(query).pipe(
              map(({ data }) => ({ status: 'loaded' as const, query, data })),
              catchError((error) =>
                of({
                  status:
                    error instanceof ApiError && [400, 404].includes(error.status)
                      ? ('invalid' as const)
                      : ('error' as const),
                  query,
                }),
              ),
              startWith({ status: 'loading' as const, query }),
            ),
          ),
        );
      }),
    ),
    { requireSync: true },
  );

  protected apply(query: VocabularyQuery): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: query });
  }

  protected resize(size: number): void {
    this.apply({ ...this.state().query, size, page: 0 });
  }

  protected go(page: number): void {
    this.apply({ ...this.state().query, page });
  }
}
