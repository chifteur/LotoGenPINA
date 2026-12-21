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

for (const viewport of [
  { width: 1024, height: 768 },
  { width: 1280, height: 900 },
  { width: 1920, height: 1080 },
  { width: 1920, height: 1300 },
  { width: 1920, height: 1301 },
]) {
  test(`fits the complete application at ${viewport.width}x${viewport.height}`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await openGame(page);

  await expect(page.locator('#number-board')).toBeVisible();
  await expect(page.locator('#checker-input')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    documentWidth: document.documentElement.scrollWidth,
    documentHeight: document.documentElement.scrollHeight,
    bodyWidth: document.body.scrollWidth,
    bodyHeight: document.body.scrollHeight,
    boardWidth: document.querySelector('#number-board').getBoundingClientRect().width,
  }));

  expect(dimensions.documentWidth).toBe(dimensions.viewportWidth);
  expect(dimensions.bodyWidth).toBe(dimensions.viewportWidth);
  expect(dimensions.documentHeight).toBeLessThanOrEqual(dimensions.viewportHeight);
  expect(dimensions.bodyHeight).toBeLessThanOrEqual(dimensions.viewportHeight);
  expect(dimensions.boardWidth).toBeGreaterThan(400);

  if (viewport.height >= 900) {
    const boardUse = await page.evaluate(() => {
      const board = document.querySelector('.board-panel').getBoundingClientRect();
      const cell = document.querySelector('.number-cell').getBoundingClientRect();
      return {
        bottom: board.bottom,
        cellHeight: cell.height,
        cellWidth: cell.width,
      };
    });

    expect(boardUse.bottom).toBeGreaterThan(viewport.height * 0.75);
    expect(boardUse.cellHeight).toBeGreaterThanOrEqual(
      viewport.height >= 1080 ? 70 : 52,
    );
    expect(boardUse.cellWidth / boardUse.cellHeight).toBeLessThan(2);
  }

  await page.locator('#draw-button').click();
  await page.locator('#checker-input').fill('1, 2, 3, 4, 5, 6, 7, 8, 9');
  await expect(page.locator('.check-result')).toHaveCount(9);

  const populatedHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(populatedHeight).toBeLessThanOrEqual(viewport.height);
  });
}

test('keeps portrait tablet layout unchanged at 768x1024 with no Options Drawer trigger', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await openGame(page);

  await expect(page.locator('#language-select')).toBeVisible();
  await expect(page.locator('#progress-label')).toBeVisible();
  await expect(page.locator('#remaining-label')).toBeVisible();
  await expect(page.locator('#latest-number')).toBeVisible();
  await expect(page.locator('#draw-button')).toBeVisible();
  await expect(page.locator('#shake-button')).toBeVisible();
  await expect(page.locator('#reset-button')).toBeVisible();
  await expect(page.locator('#recent-title')).toBeVisible();
  await expect(page.locator('#checker-input')).toBeVisible();
  await expect(page.locator('#number-board')).toBeVisible();
  await expect(page.locator('.legend')).toBeVisible();
  await expect(page.locator('.number-cell')).toHaveCount(90);
  await expect(page.getByRole('button', { name: /^(Options|Optionen|Opzioni)$/i })).toHaveCount(0);

  const metrics = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
    const uniqueIds = new Set(ids);
    return {
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      duplicateIdCount: ids.length - uniqueIds.size,
    };
  });

  expect(metrics.documentWidth).toBe(metrics.viewportWidth);
  expect(metrics.bodyWidth).toBe(metrics.viewportWidth);
  expect(metrics.duplicateIdCount).toBe(0);
});

for (const viewport of [
  { width: 360, height: 740 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`fits the single-screen Smartphone Layout without scrolling at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('requestfailed', (request) => errors.push(request.url()));

    await page.setViewportSize(viewport);
    await openGame(page);

    const dimensions = await page.evaluate(() => {
      const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
      const uniqueIds = new Set(ids);
      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        documentWidth: document.documentElement.scrollWidth,
        documentHeight: document.documentElement.scrollHeight,
        bodyWidth: document.body.scrollWidth,
        bodyHeight: document.body.scrollHeight,
        duplicateIdCount: ids.length - uniqueIds.size,
      };
    });

    expect(errors).toEqual([]);
    expect(dimensions.duplicateIdCount).toBe(0);
    expect(dimensions.documentWidth).toBe(dimensions.viewportWidth);
    expect(dimensions.bodyWidth).toBe(dimensions.viewportWidth);
    expect(dimensions.documentHeight).toBeLessThanOrEqual(dimensions.viewportHeight);
    expect(dimensions.bodyHeight).toBeLessThanOrEqual(dimensions.viewportHeight);

    await expect(page.locator('.brand')).toBeVisible();
    await expect(page.locator('.brand')).toContainText('Lotto');
    await expect(page.locator('#language-select')).toBeVisible();
    await expect(page.locator('#language-select')).toHaveAttribute('aria-label', 'Language');
    await expect(page.locator('.language-picker > [data-i18n="language"]')).toBeHidden();

    const banner = await page.evaluate(() => {
      const heading = document.querySelector('#latest-heading').getBoundingClientRect();
      const badgeEl = document.querySelector('#latest-number');
      const badge = badgeEl.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(badgeEl).borderTopLeftRadius);
      return {
        headingRight: heading.right,
        headingCenterY: heading.top + heading.height / 2,
        badgeLeft: badge.left,
        badgeCenterY: badge.top + badge.height / 2,
        badgeWidth: badge.width,
        badgeHeight: badge.height,
        borderRadius: radius,
      };
    });

    expect(banner.headingRight).toBeLessThanOrEqual(banner.badgeLeft);
    expect(Math.abs(banner.headingCenterY - banner.badgeCenterY)).toBeLessThanOrEqual(4);
    expect(banner.badgeWidth).toBeGreaterThanOrEqual(48);
    expect(Math.abs(banner.badgeWidth - banner.badgeHeight)).toBeLessThanOrEqual(1);
    expect(banner.borderRadius).toBeGreaterThanOrEqual(8);
    expect(banner.borderRadius).toBeLessThan(banner.badgeWidth / 2 - 4);
    await expect(page.locator('#latest-caption')).toBeHidden();

    await expect(page.locator('#board-title')).toBeVisible();
    await expect(page.locator('[data-i18n="boardDescription"]')).toBeHidden();
    await expect(page.locator('.legend')).toBeHidden();
    await expect(page.locator('.number-cell')).toHaveCount(90);

    const grid = await page.evaluate(() => {
      const cells = Array.from(document.querySelectorAll('.number-cell'));
      const rects = cells.map((el) => el.getBoundingClientRect());
      const rows = new Set(rects.map((r) => Math.round(r.top)));
      const cols = new Set(rects.map((r) => Math.round(r.left)));
      const sample = cells[0];
      const sampleRect = rects[0];
      const sampleStyle = getComputedStyle(sample);
      return {
        rowCount: rows.size,
        colCount: cols.size,
        cellWidth: sampleRect.width,
        cellHeight: sampleRect.height,
        borderRadius: sampleStyle.borderTopLeftRadius,
        backgroundColor: sampleStyle.backgroundColor,
      };
    });

    expect(grid.colCount).toBe(10);
    expect(grid.rowCount).toBe(9);
    expect(grid.cellWidth).toBeGreaterThanOrEqual(26);
    expect(Math.abs(grid.cellWidth - grid.cellHeight)).toBeLessThanOrEqual(1);
    expect(grid.borderRadius).toBe('50%');
    expect(grid.backgroundColor).toBe('rgb(255, 255, 255)');

    await page.locator('#draw-button').click();
    await page.clock.fastForward(1000);
    await page.locator('#draw-button').click();
    await page.clock.runFor(20);

    await expect(page.locator('#latest-number')).toHaveClass(/new-number/);
    const latestAnimationCount = await page.locator('#latest-number').evaluate(
      (el) => el.getAnimations().length,
    );
    expect(latestAnimationCount).toBeGreaterThan(0);

    await page.clock.fastForward(1500);
    await expect(page.locator('.number-cell.animate-draw')).toHaveCount(0);
    await expect(page.locator('.number-cell.is-latest')).toHaveCSS(
      'background-color',
      'rgb(207, 232, 116)',
    );
    await expect(page.locator('.number-cell.is-drawn:not(.is-latest)')).toHaveCSS(
      'background-color',
      'rgb(70, 111, 240)',
    );

    const tokenStates = await page.evaluate(() => {
      const latest = document.querySelector('.number-cell.is-latest');
      const earlier = document.querySelector('.number-cell.is-drawn:not(.is-latest)');
      const undrawn = document.querySelector('.number-cell:not(.is-drawn)');
      return {
        latestAfter: getComputedStyle(latest, '::after').content,
        earlierColor: getComputedStyle(earlier).color,
        earlierAfter: getComputedStyle(earlier, '::after').content,
        earlierLabel: earlier.getAttribute('aria-label'),
        undrawnBg: getComputedStyle(undrawn).backgroundColor,
        undrawnLabel: undrawn.getAttribute('aria-label'),
      };
    });

    expect(tokenStates.earlierColor).toBe('rgb(255, 255, 255)');
    expect(tokenStates.earlierAfter).not.toBe('none');
    expect(tokenStates.earlierAfter).not.toBe('""');
    expect(tokenStates.earlierLabel).toMatch(/drawn/i);
    expect(tokenStates.latestAfter).not.toBe('none');
    expect(tokenStates.latestAfter).not.toBe('""');
    expect(tokenStates.undrawnBg).toBe('rgb(255, 255, 255)');
    expect(tokenStates.undrawnLabel).toMatch(/not drawn/i);

    await expect(page.locator('.eyebrow')).toBeHidden();
    await expect(page.locator('#page-title')).toBeHidden();
    await expect(page.locator('.intro-copy')).toBeHidden();
    await expect(page.locator('.progress-summary')).toBeHidden();
    await expect(page.locator('.shortcut-hint')).toBeHidden();
    await expect(page.locator('.keyboard-note')).toBeHidden();
    await expect(page.locator('.secondary-actions')).toBeHidden();
    await expect(page.locator('.recent-section')).toBeHidden();
    await expect(page.locator('.checker')).toBeHidden();

    const drawGeometry = await page.evaluate(() => {
      const board = document.querySelector('.board-panel').getBoundingClientRect();
      const button = document.querySelector('#draw-button').getBoundingClientRect();
      return {
        boardBottom: board.bottom,
        boardWidth: board.width,
        buttonTop: button.top,
        buttonBottom: button.bottom,
        buttonWidth: button.width,
        viewportHeight: window.innerHeight,
      };
    });

    await expect(page.locator('#draw-button')).toBeVisible();
    expect(drawGeometry.buttonTop).toBeGreaterThanOrEqual(drawGeometry.boardBottom);
    expect(Math.abs(drawGeometry.buttonWidth - drawGeometry.boardWidth)).toBeLessThanOrEqual(1);
    expect(drawGeometry.viewportHeight - drawGeometry.buttonBottom).toBeGreaterThanOrEqual(48);

    await page.clock.fastForward(1000);
    await expect(page.locator('#draw-button')).toBeEnabled();
    await page.locator('#draw-button').click();
    await page.clock.runFor(20);
    await expect(page.locator('#draw-button')).toBeDisabled();
    await expect(page.locator('#draw-button')).toHaveClass(/is-cooling-down/);
    await expect(page.locator('#draw-progress')).toHaveCSS('animation-duration', '1s');
    await page.clock.fastForward(980);
    await expect(page.locator('#draw-button')).toBeEnabled();
    await expect(page.locator('#draw-button')).not.toHaveClass(/is-cooling-down/);
  });
}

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
  await expect(page.locator('#draw-button')).toHaveClass(/is-cooling-down/);
  await expect(page.locator('#draw-progress')).toHaveCSS('animation-duration', '1s');
  await expect(page.locator('#remaining-label')).toHaveText('89 remaining');
  await page.clock.fastForward(979);
  await expect(page.locator('#draw-button')).toBeDisabled();
  await page.clock.fastForward(1);
  await expect(page.locator('#draw-button')).toBeEnabled();
  await expect(page.locator('#draw-button')).not.toHaveClass(/is-cooling-down/);
});

test('Space always draws regardless of focused page control', async ({ page }) => {
  await openGame(page);

  await page.locator('#shake-button').focus();
  await page.locator('#shake-button').press('Space');
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  await expect(page.locator('#toast')).toBeHidden();
  await page.clock.fastForward(1000);
  await page.locator('#checker-input').fill('12');
  await page.locator('#checker-input').press('Space');

  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(2);
  await expect(page.locator('#checker-input')).toHaveValue('12');

  await page.clock.fastForward(1000);
  await page.locator('#language-select').focus();
  await page.locator('#language-select').press('Space');
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(3);
});

test('restarts the latest-number animation after rapid Space presses', async ({ page }) => {
  await openGame(page);

  await page.locator('body').press('Space');
  await page.clock.runFor(20);
  const firstNumber = await page.locator('#latest-number').textContent();

  for (let press = 0; press < 3; press += 1) {
    await page.locator('body').press('Space');
  }

  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  await page.clock.fastForward(980);
  await page.locator('body').press('Space');
  await page.clock.runFor(20);

  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(2);
  await expect(page.locator('#latest-number')).not.toHaveText(firstNumber);
  await expect(page.locator('#latest-number')).toHaveClass(/new-number/);
  await expect(page.locator('.number-cell.animate-draw')).toHaveCount(1);

  const animationState = await page.locator('#latest-number').evaluate((element) => {
    const animation = element.getAnimations()[0];
    return {
      count: element.getAnimations().length,
      playState: animation?.playState,
    };
  });

  expect(animationState.count).toBeGreaterThan(0);
  expect(animationState.playState).toBe('running');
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
  await expect(page.locator('#toast-progress')).toHaveClass(/is-running/);
  const progressAnimation = await page.locator('#toast-progress').evaluate((element) => {
    const animation = element.getAnimations()[0];
    return {
      count: element.getAnimations().length,
      duration: getComputedStyle(element).animationDuration,
      playState: animation?.playState,
    };
  });
  expect(progressAnimation).toEqual({
    count: 1,
    duration: '5s',
    playState: 'running',
  });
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
  await expect(page.locator('.check-result.is-drawn')).toHaveCSS(
    'background-color',
    'rgb(70, 111, 240)',
  );
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);

  await page.locator('#checker-input').fill(`${drawnNumber}, `);
  await expect(page.locator('.check-result')).toHaveCount(1);
  await expect(page.locator('#checker-error')).toBeEmpty();
  await expect(page.locator('#clear-checker')).toBeVisible();

  await page.getByRole('button', { name: 'Clear numbers' }).click();
  await expect(page.locator('#checker-input')).toHaveValue('');
  await expect(page.locator('.check-result')).toHaveCount(0);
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

test('restores an active game after reload and reset clears the saved game', async ({ page }) => {
  await openGame(page);
  await page.locator('#draw-button').click();
  const latest = await page.locator('#latest-number').textContent();

  await page.reload();

  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  await expect(page.locator('#latest-number')).toHaveText(latest);
  await expect(page.locator('#remaining-label')).toHaveText('89 remaining');
  await expect(page.locator('#draw-button')).toBeDisabled();
  await page.clock.fastForward(1000);
  await expect(page.locator('#draw-button')).toBeEnabled();

  await page.locator('#reset-button').click();
  await page.getByRole('button', { name: 'Clear everything' }).click();
  expect(await page.evaluate(() => localStorage.getItem('loto-game'))).toBeNull();
  await page.reload();
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(0);
});

test('expired restored cooldown never leaves drawing disabled', async ({ page }) => {
  await openGame(page);
  await page.locator('#draw-button').click();
  await expect(page.locator('#draw-button')).toBeDisabled();

  await page.clock.fastForward(1500);
  await page.reload();

  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  await expect(page.locator('#draw-button')).toBeEnabled();
  await page.locator('#draw-button').click();
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(2);
});

test('resynchronizes an active cooldown when the tab regains visibility', async ({ page }) => {
  await openGame(page);
  await page.locator('#draw-button').click();
  await page.clock.fastForward(1000);

  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('#draw-button')).toBeEnabled();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.locator('body').press('Space');
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(2);
});

test('expires saved games after 24 hours and ignores malformed state', async ({ page }) => {
  await openGame(page);
  await page.locator('#draw-button').click();

  await page.evaluate(() => {
    const snapshot = JSON.parse(localStorage.getItem('loto-game'));
    snapshot.savedAt = Date.now() - (24 * 60 * 60 * 1000);
    localStorage.setItem('loto-game', JSON.stringify(snapshot));
  });
  await page.reload();
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('loto-game'))).toBeNull();

  await page.evaluate(() => localStorage.setItem('loto-game', '{broken'));
  await page.reload();
  await expect(page.locator('.number-cell.is-drawn')).toHaveCount(0);
  await expect(page.locator('#remaining-label')).toHaveText('90 remaining');
});
