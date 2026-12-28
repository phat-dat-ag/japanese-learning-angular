import { isRecord } from '../../core/api/api-response.model';

export interface VocabularyQuery {
  readonly keyword?: string;
  readonly level?: string;
  readonly lessonId?: number;
  readonly page: number;
  readonly size: number;
}

export interface SearchItem {
  readonly id: number;
  readonly word: string;
  readonly reading?: string;
  readonly matchedReading?: string;
  readonly meaningVi?: string;
  readonly partsOfSpeech: readonly { readonly code: string; readonly nameVi: string }[];
  readonly levels: readonly { readonly code: string; readonly name: string }[];
  readonly lessons: readonly {
    readonly lessonId: number;
    readonly lessonNumber: number;
    readonly levelCode: string;
    readonly title: string;
    readonly matchesFilter: boolean;
  }[];
}

export interface VocabularyPage {
  readonly items: readonly SearchItem[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

function integer(value: unknown, min = 0): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min;
}

function text(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim();
}

function validItem(value: unknown): value is SearchItem {
  if (!isRecord(value) || !integer(value['id'], 1) || !text(value['word'])) return false;
  const parts = value['partsOfSpeech'];
  const levels = value['levels'];
  const lessons = value['lessons'];
  return (
    ['reading', 'matchedReading', 'meaningVi'].every(
      (key) => value[key] == null || text(value[key]),
    ) &&
    Array.isArray(parts) &&
    parts.every((p) => isRecord(p) && text(p['code']) && text(p['nameVi'])) &&
    Array.isArray(levels) &&
    levels.every((l) => isRecord(l) && text(l['code']) && text(l['name'])) &&
    Array.isArray(lessons) &&
    lessons.every(
      (l) =>
        isRecord(l) &&
        integer(l['lessonId'], 1) &&
        integer(l['lessonNumber'], 1) &&
        text(l['levelCode']) &&
        text(l['title']) &&
        typeof l['matchesFilter'] === 'boolean',
    )
  );
}

export function isVocabularyPage(value: unknown): value is VocabularyPage {
  if (!isRecord(value)) return false;
  const { items, page, size, totalElements, totalPages } = value;
  return (
    integer(page) &&
    integer(size, 1) &&
    size <= 100 &&
    integer(totalElements) &&
    integer(totalPages) &&
    totalPages === Math.ceil(totalElements / size) &&
    Array.isArray(items) &&
    items.length <= size &&
    items.every(validItem) &&
    new Set(items.map((item) => item.id)).size === items.length
  );
}
