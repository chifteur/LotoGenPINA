import { expect, test } from '@playwright/test';

async function openGame(page) {
  const start = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

test('renders 90 available numbers with no failed production assets', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', (request) => errors.push(request.url()));

  await openGame(page);

  await expect(page.locator('.number-cell')).toHaveCount(90);
  await expect(page.locator('#remaining-label')).toHaveText('90 remaining');
  await expect(page.locator('#latest-number')).toHaveText('—');
  expect(errors).toEqual([]);
});

test('keeps the tablet layout within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await openGame(page);

  await expect(page.locator('#number-board')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    boardWidth: document.querySelector('#number-board').getBoundingClientRect().width,
  }));

  expect(dimensions.document).toBe(dimensions.viewport);
  expect(dimensions.boardWidth).toBeGreaterThan(400);
});

test('rapid clicks draw one number and enforce the one-second cooldown', async ({ page }) => {
  await openGame(page);

  await page.locator('#draw-button').evaluate((button) => {
    button.click();
    button.click();
  });
  await page.clock.runFor(20);

  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  await expect(page.locator('.number-cell.animate-draw')).toHaveCount(1);
  await expect(page.locator('#latest-number')).toHaveClass(/new-number/);
  await expect(page.locator('#draw-button')).toBeDisabled();
  await expect(page.locator('#remaining-label')).toHaveText('89 remaining');
  await page.clock.fastForward(979);
  await expect(page.locator('#draw-button')).toBeDisabled();
  await page.clock.fastForward(1);
  await expect(page.locator('#draw-button')).toBeEnabled();
});

test('Space draws once but not while a field has focus', async ({ page }) => {
  await openGame(page);

  await page.locator('body').press('Space');
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  await page.clock.fastForward(1000);
  await page.locator('#checker-input').fill('12');
  await page.locator('#checker-input').press('Space');

  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  await expect(page.locator('#checker-input')).toHaveValue('12 ');
});

test('reset requires confirmation and preserves the game when cancelled', async ({ page }) => {
  await openGame(page);
  await page.locator('#draw-button').click();
  await page.locator('#reset-button').click();

  await expect(page.locator('#reset-dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);

  await page.locator('#reset-button').click();
  await page.getByRole('button', { name: 'Clear everything' }).click();
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(0);
  await expect(page.locator('#remaining-label')).toHaveText('90 remaining');
  await expect(page.locator('#latest-number')).toHaveText('—');
});

test('shake toast disappears after five seconds and can be translated', async ({ page }) => {
  await openGame(page);

  await page.locator('#shake-button').click();
  await expect(page.locator('#toast')).toBeVisible();
  await expect(page.locator('#toast-message')).toHaveText('The bag has been shaken.');
  await page.clock.fastForward(4999);
  await expect(page.locator('#toast')).toBeVisible();
  await page.clock.fastForward(1);
  await expect(page.locator('#toast')).toBeHidden();
});

test('checker updates directly and validates input without changing the game', async ({ page }) => {
  await openGame(page);
  await page.locator('#draw-button').click();
  const drawnNumber = await page.locator('.number-cell.is-drawn').textContent();

  await page.locator('#checker-input').fill(`${drawnNumber}, 91`);
  await expect(page.locator('#checker-input')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#checker-error')).toContainText('between 1 and 90');

  await page.locator('#checker-input').fill(`${drawnNumber}, 45`);
  await expect(page.locator('.check-result')).toHaveCount(2);
  await expect(page.locator('.check-result.is-drawn strong')).toHaveText(drawnNumber);
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
});

test('language selector translates the interface and persists across reloads', async ({ page }) => {
  await openGame(page);

  await page.locator('#language-select').selectOption('fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('button', { name: 'Tirer un numéro' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page.locator('#language-select').selectOption('de');
  await expect(page.locator('#draw-button')).toContainText('Zahl ziehen');
  await page.locator('#language-select').selectOption('it');
  await expect(page.locator('#draw-button')).toContainText('Estrai un numero');
});
