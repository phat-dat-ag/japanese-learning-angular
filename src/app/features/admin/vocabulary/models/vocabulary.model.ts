export type { VocabularyQuery, VocabularyPage } from '../../../vocabulary/vocabulary-search.model';

export type LoadState<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly data: T }
  | { readonly status: 'error'; readonly message?: string };
