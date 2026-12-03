import { expect, test, type Page } from '@playwright/test';

/** Types Fixture A into the form and calculates; returns console errors seen on the page. */
async function loadFixtureA(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  // Sky positions depend on "now"; pin it so object layout (and click targets) never drift with the calendar.
  await page.clock.setFixedTime(new Date('2026-11-27T12:00:00Z'));
  await page.goto('/');
  await page.locator('#birth-date').fill('1998-10-05');
  await page.locator('#birth-time').fill('16:00');
  await page.locator('summary').filter({ hasText: 'Enter coordinates' }).click();
  await page.locator('#lat').fill('24.8607');
  await page.locator('#lon').fill('67.0011');
  await page.getByRole('button', { name: 'Calculate chart' }).click();
  await expect(page.getByRole('slider', { name: /Your lifetime/ })).toBeVisible();
  return errors;
}

function placementCard(page: Page, label: string) {
  return page.locator('article').filter({ has: page.locator('p', { hasText: new RegExp(`^${label}$`) }) });
}

test('Load example fills a random birth and calculates', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.locator('#birth-date')).not.toHaveValue('');
  await page.getByRole('button', { name: 'Calculate chart' }).click();
  await expect(page.getByRole('slider', { name: /Your lifetime/ })).toBeVisible();
});

test.describe('The Hundred-Year Sky', () => {
  test('Fixture A: summary cards show Libra / Aries / Aquarius and Vedic Lagna Aquarius', async ({ page }) => {
    const errors = await loadFixtureA(page);
    await expect(placementCard(page, 'Sun')).toContainText('Libra');
    await expect(placementCard(page, 'Moon')).toContainText('Aries');
    await expect(placementCard(page, 'Rising')).toContainText('Aquarius');
    await expect(placementCard(page, 'Lagna')).toContainText('Aquarius');
    expect(errors).toEqual([]);
  });

  test('the Age 40 chip lands exactly on the 40th birthday', async ({ page }) => {
    const errors = await loadFixtureA(page);
    await page.getByRole('button', { name: /^Age 40:/ }).click();
    const slider = page.getByRole('slider', { name: /Your lifetime/ });
    await expect(slider).toHaveAttribute('aria-valuetext', /2038/);
    await expect(slider).toHaveAttribute('aria-valuetext', /Age 40 years, 0 months, 0 days/);
    await expect(slider).toHaveAttribute('aria-valuetext', /4:00 pm/);
    expect(errors).toEqual([]);
  });

  test('pressing Play moves the date', async ({ page }) => {
    const errors = await loadFixtureA(page);
    const slider = page.getByRole('slider', { name: /Your lifetime/ });
    const before = await slider.getAttribute('aria-valuenow');
    await page.getByRole('button', { name: 'Play forward in time' }).click();
    await expect.poll(async () => Number(await slider.getAttribute('aria-valuenow')), { timeout: 5000 }).toBeGreaterThan(Number(before) + 3_600_000);
    await page.getByRole('button', { name: 'Pause' }).first().click();
    expect(errors).toEqual([]);
  });

  test('focusing Libra shows how Libra is affected', async ({ page }) => {
    const errors = await loadFixtureA(page);
    await page.getByRole('radiogroup', { name: 'Sign in focus' }).getByRole('radio', { name: /^Libra/ }).click();
    await expect(page.getByRole('heading', { name: 'How Libra is affected right now' })).toBeVisible();
    await expect(page.locator('#affect')).toContainText(/Supportive|Mixed|Challenging/);
    expect(errors).toEqual([]);
  });
});

test.describe('Review fixes', () => {
  test('pressing T on the timeline jumps back to today after another jump', async ({ page }) => {
    const errors = await loadFixtureA(page);
    const slider = page.getByRole('slider', { name: /Your lifetime/ });
    await page.getByRole('button', { name: /^Age 40:/ }).click();
    await expect(slider).toHaveAttribute('aria-valuetext', /2038/);
    await slider.focus();
    await page.keyboard.press('t');
    await expect(slider).not.toHaveAttribute('aria-valuetext', /2038/, { timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test('a planet card takes focus and closes with Escape', async ({ page }) => {
    const errors = await loadFixtureA(page);
    const planet = page.locator('.obj--body').first();
    await planet.click();
    const card = page.locator('.object-card');
    await expect(card).toBeVisible();
    await expect(page.locator('.object-card-close')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
    expect(errors).toEqual([]);
  });
});
