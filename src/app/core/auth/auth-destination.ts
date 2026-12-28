import { AuthUser } from './auth.models';

export function authDestination(user: AuthUser): '/admin' | '/flashcards' {
  return user.role === 'Admin' ? '/admin' : '/flashcards';
}

// Only the exact lookup path and search parameters can survive sign-in.
function lookupDestination(value: string | null | undefined, path: string): string | null {
  if (!value || value.split('?')[0] !== path || value.includes('#')) return null;
  const params = new URLSearchParams(value.slice(path.length + 1));
  const allowed = ['keyword', 'level', 'lessonId', 'page', 'size'];
  return Array.from(params.keys()).every(key => allowed.includes(key)) ? value : null;
}

export function quizSessionDestination(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.match(/^\/kanji-quiz\/sessions\/([1-9]\d*)(?:\/results)?$/);
  return match && Number.isSafeInteger(Number(match[1])) ? value : null;
}

// Preserve only explicitly supported learning-session URLs through authentication.
export function learningSessionDestination(value: string | null | undefined): string | null {
  const lookup = lookupDestination(value, '/vocabulary');
  if (lookup) return lookup;
  const quiz = quizSessionDestination(value);
  if (quiz) return quiz;
  const match = value?.match(/^\/flashcards\/sessions\/([1-9]\d*)$/);
  return match && Number.isSafeInteger(Number(match[1])) ? value! : null;
}

export function adminGrammarDestination(value: string | null | undefined): string | null {
  if (!value) return null;
  const lookup = lookupDestination(value, '/admin/vocabulary-lookup');
  if (lookup) return lookup;
  const match = value.match(/^\/admin\/grammar(?:\/([1-9]\d*)|\?level=N[1-5])?$/);
  return match && (!match[1] || Number.isSafeInteger(Number(match[1]))) ? value : null;
}
