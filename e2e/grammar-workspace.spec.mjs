import { test, expect } from '@playwright/test';

// Headless Chrome normally hides the scrollbar gutter.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

// Run after npm run build. Serve the production bundle entirely via interception.
const origin = 'http://workspace.test';
const lesson = {
  id: 9,
  levelId: 72,
  lessonNumber: 3,
  title: 'Particles',
  description: null,
  displayOrder: 20,
};
const timestamp = '2026-11-06T01:00:00.123456';
const question = {
  id: 42,
  version: 7,
  sourceType: 'CUSTOM',
  status: 'DRAFT',
  sentenceReading: 'がっこうへいく',
  targetStart: 0,
  targetLength: 4,
  targetReading: 'がっこう',
  vocabularyId: 42,
  levelIds: [72],
  lessonIds: [9],
  sourceInvalidated: false,
  eligibleForNewGames: false,
  options: ['学校', '学生', '先生', '電車'].map((text, i) => ({
    id: i + 1,
    text,
    correct: i === 0,
  })),
  createdAt: timestamp,
  updatedAt: timestamp,
};
async function mockApp(page, role) {
  await page.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    const path = url.pathname;
    if (request.isNavigationRequest())
      return route.fulfill({ path: 'dist/japanese-learning/browser/index.html' });
    if (!path.startsWith('/api/'))
      return route.fulfill({ path: 'dist/japanese-learning/browser/' + path.slice(1) });
    if (path === '/api/auth/login')
      return route.fulfill({
        json: { accessToken: 'access', refreshToken: 'refresh', expiresIn: 3600 },
      });
    if (path === '/api/auth/me')
      return route.fulfill({
        json: { userId: 'account', username: role, email: 'test@example.test', role },
      });
    const send = (data) =>
      route.fulfill({
        headers: { ETag: '"revision-2"' },
        json: { success: true, data, meta: { timestamp, traceId: 'trace', correlationId: 'test' } },
      });
    if (path === '/api/v1/kanji-quiz/config')
      return send({
        totalQuestions: 8,
        maxQuestionCount: 100,
        levels: [{ id: 72, code: 'N5', name: 'JLPT N5', questionCount: 8 }],
        lessons: [{ id: 9, levelId: 72, lessonNumber: 3, title: 'Particles', questionCount: 3 }],
      });
    if (path === '/api/v1/flashcards')
      return send({
        flashcardItems: [{ id: 42, word: 'Japanese' }],
        page: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1,
      });
    if (path === '/api/v1/flashcards/42')
      return send({
        vocabulary: { id: 42, word: 'Japanese', normalizedWord: 'Japanese' },
        readings: [],
        meanings: [],
        partsOfSpeech: [],
        levels: [],
        lessons: [],
        kanji: [],
        examples: [],
      });
    if (path === '/api/v1/admin/kanji-quiz/questions')
      return send({ items: [question], page: 0, size: 20, totalElements: 1, totalPages: 1 });
    if (path === '/api/v1/admin/kanji-quiz/questions/42') return send(question);
    if (path === '/api/v1/lessons') return send([lesson]);
    if (path === '/api/v1/lessons/9') return send(lesson);
    if (path === '/api/v1/jlpt-levels') return send([{ id: 72, code: 'N5', name: 'N5' }]);
    if (path === '/api/v1/lessons/9/content')
      return send({
        lessonId: 9,
        schemaVersion: 1,
        version: 2,
        createdAt: timestamp,
        updatedAt: timestamp,
        content: {
          blocks: [
            { id: 'p', type: 'paragraph', inlines: [{ text: 'Sample content', marks: [] }] },
          ],
        },
      });
    return route.fulfill({ status: 503 });
  });
}
async function login(page) {
  await page.getByLabel('Email', { exact: true }).fill('test@example.test');
  await page.getByLabel('Password', { exact: true }).fill('test-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
async function checkPage(page, base, detail = false) {
  const admin = base === '/admin/grammar';
  const shell = page.locator(admin ? 'app-admin-layout' : 'app-main-layout');
  if (detail) await expect(shell.locator('article')).toContainText('Sample content');
  else await expect(shell.locator('main a[href="' + base + '/9"]')).toBeVisible();
  await expect(page.locator('app-admin-layout,app-main-layout')).toHaveCount(1);
  await expect(page.locator('app-header')).toHaveCount(1);
  await expect(page.locator('app-footer')).toHaveCount(admin ? 0 : 1);
  if (admin) {
    await expect(page.locator('aside,app-sidebar')).toHaveCount(1);
    await expect(page.locator('#admin-navigation a[aria-current="page"]')).toHaveAttribute(
      'href',
      base,
    );
  }
  expect(
    await page.evaluate(() =>
      [document.documentElement, document.querySelector('main')].every(
        (e) => e.scrollWidth <= e.clientWidth,
      ),
    ),
  ).toBe(true);
}
const viewports = [
  [1440, 900],
  [1024, 768],
  [768, 820],
  [390, 740],
  [320, 480],
];
for (const [width, height] of viewports) {
  test('Admin grammar ' + width + 'x' + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await mockApp(page, 'Admin');
    await page.goto(origin + '/login');
    await login(page);
    const nav = page.locator('#admin-navigation');
    await expect(page).toHaveURL(origin + '/admin');
    if (width < 1024) await page.getByRole('button', { name: 'Menu' }).click();
    await expect(nav).toBeVisible();
    const base = '/admin/grammar';
    expect(await nav.locator('a').evaluateAll((links) => links.map((a) => a.pathname))).toEqual([
      '/admin',
      '/admin/vocabulary',
      '/admin/lessons',
      '/admin/users',
      '/admin/settings',
      '/admin/kanji-quiz/questions',
      base,
    ]);
    const header = await page.locator('app-header').elementHandle();
    const headerSize = () =>
      page.locator('app-header header').evaluate((el) => [el.offsetWidth, el.offsetHeight]);
    const initialSize = await headerSize();
    await nav.getByText('Read grammar lessons').click();
    await checkPage(page, base);
    await page.locator('main a[href="/admin/grammar/9"]').click();
    await checkPage(page, base, true);
    expect(await headerSize()).toEqual(initialSize);
    await page.goBack();
    await checkPage(page, base);
    await page.goForward();
    await checkPage(page, base, true);
    await page.getByText('Back to N5 lessons').click();
    await expect(page).toHaveURL(origin + base + '?level=N5');
    await checkPage(page, base);
    expect(await header.evaluate((el) => el.isConnected)).toBe(true);
    for (const suffix of ['', '?level=N5', '/9']) {
      const url = origin + base + suffix;
      await page.goto(url);
      for (const reload of [false, true]) {
        if (reload) await page.reload();
        await login(page);
        await expect(page).toHaveURL(url);
        await checkPage(page, base, suffix === '/9');
      }
    }
  });
  test('Learner grammar ' + width + 'x' + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await mockApp(page, 'User');
    await page.goto(origin + '/admin/grammar/9');
    await login(page);
    await expect(page).toHaveURL(origin + '/flashcards');
    if (width < 1024) await page.getByLabel('Toggle sidebar').click();
    await page.locator('app-sidebar a[href="/grammar"]').click();
    await checkPage(page, '/grammar');
    await page.locator('main a[href="/grammar/9"]').click();
    await checkPage(page, '/grammar', true);
    await page.getByText('Back to N5 lessons').click();
    await checkPage(page, '/grammar');
  });
}

test('Admin sidebar sections keep the same shell', async ({ page }) => {
  await mockApp(page, 'Admin');
  await page.goto(origin + '/login');
  await login(page);
  const nav = page.locator('#admin-navigation');
  await expect(nav).toBeVisible();
  const shell = await page.locator('app-admin-layout').elementHandle();
  for (const href of [
    '/admin/vocabulary',
    '/admin/lessons',
    '/admin/users',
    '/admin/settings',
    '/admin/kanji-quiz/questions',
    '/admin',
  ]) {
    await nav.locator('a[href="' + href + '"]').click();
    await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', href);
    expect(await shell.evaluate((el) => el.isConnected)).toBe(true);
    await expect(page.locator('app-main-layout')).toHaveCount(0);
  }
});

test('learner sidebar and grammar reload retain existing sign-in rules', async ({ page }) => {
  await mockApp(page, 'User');
  await page.goto(origin + '/grammar/9');
  await expect(page).toHaveURL(origin + '/login');
  await login(page);
  await expect(page).toHaveURL(origin + '/flashcards');
  for (const path of [
    '/',
    '/vocabulary',
    '/kanji',
    '/daily-practice',
    '/progress',
    '/kanji-quiz',
    '/grammar',
  ]) {
    await page.locator('app-sidebar a[href="' + path + '"]').click();
    await expect(page).toHaveURL(origin + path);
    await expect(page.locator('app-main-layout main')).toBeVisible();
    await expect(page.locator('app-footer')).toHaveCount(1);
    if (path === '/kanji-quiz') await expect(page.locator('#level')).toBeVisible();
  }
  await page.locator('main a[href="/grammar/9"]').click();
  await checkPage(page, '/grammar', true);
  await page.reload();
  await expect(page).toHaveURL(origin + '/login');
  await login(page);
  await expect(page).toHaveURL(origin + '/flashcards');
});

test.describe('Admin content alignment', () => {
  async function geometry(page) {
    return page.locator('main router-outlet + *').evaluate((host) => {
      const box = (el) => {
        const rect = el.getBoundingClientRect();
        return [
          rect.left,
          rect.right,
          rect.width,
          rect.top + el.closest('app-admin-layout > div').scrollTop,
        ];
      };
      const shell = host.closest('app-admin-layout > div');
      const content = host.matches('app-grammar-lessons, app-grammar-lesson-reader')
        ? host.firstElementChild
        : host;
      return {
        outer: box(host),
        content: box(content),
        overflow: [document.documentElement, shell, host].some(
          (el) => el.scrollWidth > el.clientWidth,
        ),
        documentScroll: document.documentElement.scrollHeight > innerHeight,
      };
    });
  }

  for (const [width, height] of [...viewports, [1920, 1080]]) {
    test('Dashboard boundaries at ' + width + 'x' + height, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await mockApp(page, 'Admin');
      await page.goto(origin + '/login');
      await login(page);
      await expect(page.locator('app-admin-dashboard section').first()).toBeVisible();
      const menu = page.getByRole('button', { name: 'Menu', exact: true });
      const nav = page.locator('#admin-navigation');
      const reference = await geometry(page);
      expect(reference.overflow).toBe(false);
      expect(reference.documentScroll).toBe(false);
      const gutter = await page
        .locator('app-admin-layout > div')
        .evaluate((el) => innerWidth - el.clientWidth);
      const pad = width >= 1024 ? 32 : width >= 640 ? 24 : 16;
      const sidebar = width >= 1024 ? 256 : 0;
      const available = width - sidebar - (width >= 1280 ? 0 : gutter);
      const left = sidebar + Math.max(0, (available - 1280) / 2) + pad;
      const size = Math.min(1280, available) - 2 * pad;
      expect(reference.outer).toEqual([
        left,
        left + size,
        size,
        width >= 1024 ? 96 : width >= 640 ? 173 : 165,
      ]);
      const toggleMenu = async (open) => {
        await menu.click();
        await expect(menu).toHaveAttribute('aria-expanded', String(open));
      };
      let expanded;
      if (width < 1024) {
        await toggleMenu(true);
        expanded = await geometry(page);
        await toggleMenu(false);
      }
      const check = async () => {
        await expect.poll(() => geometry(page)).toEqual(reference);
        if (expanded) {
          await toggleMenu(true);
          await expect.poll(() => geometry(page)).toEqual(expanded);
          await toggleMenu(false);
        }
      };
      for (const [section, children] of [
        ['vocabulary', ['42', 'import']],
        ['lessons', ['new', '9/edit', '9/content', 'import', 'import/metadata']],
        ['users', []],
        ['settings', []],
        ['kanji-quiz/questions', ['new', '42/edit', 'import']],
        ['grammar', ['9']],
      ]) {
        const base = '/admin/' + section;
        const open = async () => {
          if (width < 1024) await toggleMenu(true);
          await nav.locator('a[href="' + base + '"]').click();
          await expect(page).toHaveURL(origin + base);
          await expect(page.locator('main h1')).toBeVisible();
        };
        await open();
        await check();
        for (const child of children) {
          const path = base + '/' + child;
          await page.locator(`main a[href="${path}"], main a[href^="${path}?"]`).first().click();
          await expect.poll(() => new URL(page.url()).pathname).toBe(base + '/' + child);
          await expect(page.locator('main h1')).toBeVisible();
          await expect(page.locator('main [role=alert]').filter({ hasText: /\S/ })).toHaveCount(0);
          await check();
          await open();
        }
        if (section === 'lessons') {
          const pending = Promise.withResolvers();
          await page.route('**/api/v1/lessons?level=N4', async (route) => {
            await pending.promise;
            await route.fulfill({
              json: {
                success: true,
                data: [],
                meta: { timestamp, traceId: 'test', correlationId: 'test' },
              },
            });
          });
          await page.locator('#lesson-level').click();
          await page.getByRole('option', { name: 'N4', exact: true }).click();
          await expect(page.getByText('Loading lessons', { exact: false })).toBeVisible();
          await check();
          pending.resolve();
          await expect(page.getByText('No lessons in N4 yet.')).toBeVisible();
          await check();
          await page.route('**/api/v1/lessons?level=N3', (route) =>
            route.fulfill({
              json: {
                success: true,
                data: Array.from({ length: 40 }, (_, i) => ({
                  ...lesson,
                  id: i + 1,
                  lessonNumber: i + 1,
                  title: 'A'.repeat(180),
                })),
                meta: { timestamp, traceId: 'test', correlationId: 'test' },
              },
            }),
          );
          await page.locator('#lesson-level').click();
          await page.getByRole('option', { name: 'N3', exact: true }).click();
          await expect(page.locator('tbody tr')).toHaveCount(40);
          const layout = await page.locator('table').evaluate((table) => {
            const wrapper = table.parentElement;
            const title = table.querySelector('tbody th');
            wrapper.scrollLeft = wrapper.scrollWidth;
            return {
              titleFits: title.scrollWidth <= title.clientWidth,
              scrollLeft: wrapper.scrollLeft,
              overflow: wrapper.scrollWidth - wrapper.clientWidth,
            };
          });
          expect(layout.titleFits).toBe(true);
          expect(layout.scrollLeft).toBe(layout.overflow);
          if (width < 640) expect(layout.overflow).toBeGreaterThan(0);
          await check();
        }
      }
    });
  }
});
