import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const visible = '[data-stage] > .reading:not([hidden])';

test.describe('home', () => {
  test('shows exactly one quote of the day', async ({ page }) => {
    await page.goto('/commonplace/');
    await expect(page.locator(visible)).toHaveCount(1);
    await expect(page.locator(`${visible} blockquote`)).not.toBeEmpty();
  });

  test('next and previous move through the quotes', async ({ page }) => {
    await page.goto('/commonplace/');
    const first = await page.locator(visible).getAttribute('data-id');
    await page.locator('[data-step="1"]').click();
    const second = await page.locator(visible).getAttribute('data-id');
    expect(second).not.toBe(first);
    await page.locator('[data-step="-1"]').click();
    await expect(page.locator(visible)).toHaveAttribute('data-id', first!);
  });

  test('arrow keys step the reader', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no keyboard on the phone profile');
    await page.goto('/commonplace/');
    const first = await page.locator(visible).getAttribute('data-id');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(visible)).not.toHaveAttribute('data-id', first!);
  });

  test('a field filters the index and is kept in the URL', async ({ page }) => {
    await page.goto('/commonplace/');
    const all = await page.locator('[data-rows] > .row:not([hidden])').count();
    await page.locator('button[data-field="science"]').click();
    const shown = page.locator('[data-rows] > .row:not([hidden])');
    expect(await shown.count()).toBeLessThan(all);
    for (const f of await shown.evaluateAll((rows) => rows.map((r) => (r as HTMLElement).dataset.field))) expect(f).toBe('science');
    await expect(page).toHaveURL(/field=science/);
  });
});

test('the language switch lands on the same page', async ({ page }) => {
  await page.goto('/commonplace/q/less-is-more/');
  await page.locator('a.lang').click();
  await expect(page).toHaveURL(/\/commonplace\/ja\/q\/less-is-more\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
});

test('a short Japanese quote is set vertically on a wide screen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'vertical setting is for wide screens');
  await page.goto('/commonplace/ja/q/less-is-more/');
  const mode = await page.locator('.said.tate blockquote').evaluate((el) => getComputedStyle(el).writingMode);
  expect(mode).toBe('vertical-rl');
});

test('nothing overflows the viewport sideways', async ({ page }) => {
  for (const path of ['/commonplace/', '/commonplace/ja/', '/commonplace/people/', '/commonplace/about/']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('every portrait loads', async ({ page }) => {
  await page.goto('/commonplace/people/');
  const broken = await page
    .locator('img')
    .evaluateAll((imgs) => (imgs as HTMLImageElement[]).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
  expect(broken).toEqual([]);
});

test('the link follows the quote on screen', async ({ page }) => {
  await page.goto('/commonplace/');
  await page.locator('[data-step="1"]').click();
  const id = await page.locator(visible).getAttribute('data-id');
  await expect(page.locator('[data-here]')).toHaveAttribute('href', `/commonplace/q/${id}/`);
});

test('the source links to the Wikiquote page it was checked against', async ({ page }) => {
  await page.goto('/commonplace/q/less-is-more/');
  await expect(page.locator('.source a')).toHaveAttribute('href', /^https:\/\/en\.wikiquote\.org\/wiki\//);
});

test('an unknown page answers with the 404 page', async ({ page }) => {
  const res = await page.goto('/commonplace/nope/');
  expect(res?.status()).toBe(404);
});

for (const path of ['/commonplace/', '/commonplace/ja/', '/commonplace/people/', '/commonplace/q/less-is-more/', '/commonplace/about/']) {
  test(`no axe violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))).toEqual([]);
  });
}
