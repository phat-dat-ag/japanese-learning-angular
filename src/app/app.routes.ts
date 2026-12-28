import { Routes } from '@angular/router';
import { guestGuard, guestLayoutMatch } from './core/auth/guest.guard';
import { adminGuard, userGuard } from './core/auth/role.guard';
import { grammarReadGuard } from './features/grammar/grammar.guard';

const upcomingFeatures: Routes = [
  { path: 'kanji', data: { feature: 'Kanji' } },
  { path: 'daily-practice', data: { feature: 'Daily Practice' } },
  { path: 'progress', data: { feature: 'Progress' } },
].map((route) => ({
  ...route,
  loadComponent: () => import('./features/under-development').then((m) => m.UnderDevelopment),
}));

export const routes: Routes = [
  {
    path: '',
    canMatch: [guestLayoutMatch],
    loadComponent: () =>
      import('./core/layout/guest-layout/guest-layout').then((m) => m.GuestLayout),
    children: [
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/login').then((m) => m.Login),
      },
      {
        path: 'register',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/register').then((m) => m.Register),
      },
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/auth/guest').then((m) => m.Guest),
      },
    ],
  },
  {
    path: 'grammar',
    canActivate: [grammarReadGuard],
    canActivateChild: [grammarReadGuard],
    loadComponent: () => import('./core/layout/main-layout/main-layout').then((m) => m.MainLayout),
    loadChildren: () => import('./features/grammar/grammar.routes').then((m) => m.GRAMMAR_ROUTES),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    canActivateChild: [adminGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
    loadComponent: () =>
      import('./core/layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
  },
  {
    path: '',
    canActivate: [userGuard],
    canActivateChild: [userGuard],
    loadComponent: () => import('./core/layout/main-layout/main-layout').then((m) => m.MainLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'vocabulary',
        title: 'Vocabulary Lookup',
        loadComponent: () =>
          import('./features/vocabulary/vocabulary-lookup').then((m) => m.VocabularyLookup),
      },
      ...upcomingFeatures,
      {
        path: 'kanji-quiz',
        loadChildren: () =>
          import('./features/kanji-quiz/kanji-quiz.routes').then((m) => m.KANJI_QUIZ_ROUTES),
      },
      {
        path: 'flashcards',
        loadChildren: () =>
          import('./features/flashcard/flashcard.routes').then((m) => m.FLASHCARD_ROUTES),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
