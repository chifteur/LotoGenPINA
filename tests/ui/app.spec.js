import { expect, test } from '@playwright/test';

async function openGame(page) {
  const start = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function expectNoDuplicateIds(page) {
  const duplicateIdCount = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
    return ids.length - new Set(ids).size;
  });
  expect(duplicateIdCount).toBe(0);
}

async function expectCenterHitTarget(page, selector, expectedId) {
  const hitId = await page.evaluate(({ targetSelector, closestId }) => {
    const el = document.querySelector(targetSelector);
    const rect = el.getBoundingClientRect();
    return document.elementFromPoint(
      Math.round(rect.left + rect.width / 2),
      Math.round(rect.top + rect.height / 2),
    )?.closest(`#${closestId}`)?.id;
  }, { targetSelector: selector, closestId: expectedId });
  expect(hitId).toBe(expectedId);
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
  await expect(page.locator('#options-trigger')).toBeHidden();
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

  const metrics = await page.evaluate(() => ({
    viewportWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
  }));

  await expectNoDuplicateIds(page);
  expect(metrics.documentWidth).toBe(metrics.viewportWidth);
  expect(metrics.bodyWidth).toBe(metrics.viewportWidth);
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

    const dimensions = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      documentWidth: document.documentElement.scrollWidth,
      documentHeight: document.documentElement.scrollHeight,
      bodyWidth: document.body.scrollWidth,
      bodyHeight: document.body.scrollHeight,
    }));

    expect(errors).toEqual([]);
    await expectNoDuplicateIds(page);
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
        latestZ: Number(getComputedStyle(latest).zIndex),
        latestAfter: getComputedStyle(latest, '::after').content,
        earlierAfterZ: Number(getComputedStyle(earlier, '::after').zIndex),
        earlierColor: getComputedStyle(earlier).color,
        earlierAfter: getComputedStyle(earlier, '::after').content,
        earlierLabel: earlier.getAttribute('aria-label'),
        undrawnBg: getComputedStyle(undrawn).backgroundColor,
        undrawnLabel: undrawn.getAttribute('aria-label'),
      };
    });

    expect(tokenStates.latestZ).toBeGreaterThan(tokenStates.earlierAfterZ);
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

  test(`opens and dismisses the Options Drawer with inert background and Space guard at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openGame(page);

    const trigger = page.getByRole('button', { name: 'Options' });
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    const triggerGeometry = await page.evaluate(() => {
      const drawRect = document.querySelector('#draw-button').getBoundingClientRect();
      const triggerRect = document.querySelector('#options-trigger').getBoundingClientRect();
      return {
        drawBottom: drawRect.bottom,
        triggerTop: triggerRect.top,
        triggerBottom: triggerRect.bottom,
        viewportHeight: window.innerHeight,
        documentHeight: document.documentElement.scrollHeight,
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      };
    });

    expect(triggerGeometry.triggerTop).toBeGreaterThanOrEqual(triggerGeometry.drawBottom);
    expect(triggerGeometry.triggerBottom).toBeLessThanOrEqual(triggerGeometry.viewportHeight);
    expect(triggerGeometry.documentHeight).toBeLessThanOrEqual(triggerGeometry.viewportHeight);
    expect(triggerGeometry.documentWidth).toBe(triggerGeometry.viewportWidth);

    const drawer = page.getByRole('dialog', { name: 'Options' });
    await expect(drawer).toBeHidden();

    // Draw two numbers so progress and Recent Draws have live data
    await page.locator('#draw-button').click();
    const firstDrawn = (await page.locator('#latest-number').textContent()).trim();
    await page.clock.fastForward(1000);
    await page.locator('#draw-button').click();
    const secondDrawn = (await page.locator('#latest-number').textContent()).trim();
    await page.clock.fastForward(1000);

    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer).toBeVisible();
    await expect(page.locator('#options-backdrop')).toBeVisible();
    await expect(drawer.locator('#options-close')).toBeFocused();
    await page.locator('#options-drawer').evaluate(
      (el) => Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );

    // Background shell is inert so focus and assistive tech stay inside the drawer
    expect(await page.evaluate(() => document.querySelector('.page-shell').inert)).toBe(true);
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press('Tab');
      const insidePageShell = await page.evaluate(
        () => Boolean(document.activeElement?.closest('.page-shell')),
      );
      expect(insidePageShell).toBe(false);
    }

    // Verify z-index layering above drawn badge (z-index: 2) and below toast (z-index: 20), plus internal scroll
    await expectNoDuplicateIds(page);
    const drawerStyles = await page.evaluate(() => {
      const backdrop = document.querySelector('#options-backdrop');
      const drawerEl = document.querySelector('#options-drawer');
      const bodyEl = document.querySelector('#options-drawer-body');
      const toastEl = document.querySelector('#toast');
      return {
        backdropZ: Number(getComputedStyle(backdrop).zIndex),
        drawerZ: Number(getComputedStyle(drawerEl).zIndex),
        toastZ: Number(getComputedStyle(toastEl).zIndex),
        bodyOverflowY: getComputedStyle(bodyEl).overflowY,
        drawerBottom: drawerEl.getBoundingClientRect().bottom,
        viewportHeight: window.innerHeight,
      };
    });

    expect(drawerStyles.backdropZ).toBeGreaterThan(2);
    expect(drawerStyles.drawerZ).toBeGreaterThan(drawerStyles.backdropZ);
    expect(drawerStyles.drawerZ).toBeLessThan(drawerStyles.toastZ);
    expect(['auto', 'scroll']).toContain(drawerStyles.bodyOverflowY);
    expect(Math.abs(drawerStyles.drawerBottom - drawerStyles.viewportHeight)).toBeLessThanOrEqual(1);

    // Verify read-only and interactive singleton contents inside the open drawer
    await expect(drawer.locator('#progress-label')).toHaveText('2 drawn out of 90');
    await expect(drawer.locator('#remaining-label')).toHaveText('88 remaining');
    await expect(drawer.locator('.legend')).toBeVisible();
    await expect(drawer.locator('#recent-list li')).toHaveCount(2);
    await expect(drawer.locator('#recent-list li').nth(0)).toHaveText(secondDrawn);
    await expect(drawer.locator('#recent-list li').nth(1)).toHaveText(firstDrawn);
    await expect(drawer.locator('#shake-button')).toBeVisible();
    await expect(drawer.locator('#reset-button')).toBeVisible();
    await expect(drawer.locator('#checker-input')).toBeVisible();

    // Space on Close activates the button instead of drawing behind the drawer
    await drawer.locator('#options-close').focus();
    await page.keyboard.press('Space');
    await expect(drawer).toBeHidden();
    await expect(page.locator('#options-backdrop')).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => document.querySelector('.page-shell').inert)).toBe(false);
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(2);

    // Dismiss via Close button click
    await trigger.click();
    await drawer.getByRole('button', { name: 'Close' }).click();
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();

    // Reopen and dismiss via dimmed backdrop click (top area above sheet)
    await trigger.click();
    await expect(drawer).toBeVisible();
    await page.locator('#options-backdrop').click({ position: { x: Math.round(viewport.width / 2), y: 20 } });
    await expect(drawer).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();

    // Reopen and dismiss via Escape
    await trigger.click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();

    // Respects prefers-reduced-motion: reduce
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await trigger.click();
    await expect(drawer).toBeVisible();
    const reducedDuration = await page.locator('#options-drawer').evaluate(
      (el) => parseFloat(getComputedStyle(el).animationDuration),
    );
    expect(reducedDuration).toBeLessThanOrEqual(0.01);
  });

  test(`validates and clears numbers in the Number Checker inside the Options Drawer at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openGame(page);

    await page.locator('#draw-button').click();
    const drawnNumber = (await page.locator('.number-cell.is-drawn').textContent()).trim();
    const undrawnCandidate = drawnNumber === '45' ? '46' : '45';
    await page.clock.fastForward(1000);

    const drawer = page.getByRole('dialog', { name: 'Options' });
    await page.getByRole('button', { name: 'Options' }).click();
    await expect(drawer).toBeVisible();

    const checkerInput = drawer.locator('#checker-input');
    await checkerInput.scrollIntoViewIfNeeded();
    await checkerInput.fill(`${drawnNumber}, 91`);
    await expect(checkerInput).toHaveAttribute('aria-invalid', 'true');
    await expect(drawer.locator('#checker-error')).toContainText('between 1 and 90');

    await checkerInput.fill(`${drawnNumber}, ${undrawnCandidate}, 1, 2, 3, 4, 5, 6, 7`);
    await expect(drawer.locator('.check-result.is-drawn strong')).toHaveText(drawnNumber);
    await expect(drawer.locator('.check-result.is-drawn')).toHaveCSS(
      'background-color',
      'rgb(70, 111, 240)',
    );
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);

    const overflow = await page.evaluate(() => {
      const body = document.querySelector('#options-drawer-body');
      const drawerEl = document.querySelector('#options-drawer');
      return {
        docScrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        drawerScrollWidth: drawerEl.scrollWidth,
        drawerClientWidth: drawerEl.clientWidth,
        bodyScrollWidth: body.scrollWidth,
        bodyClientWidth: body.clientWidth,
      };
    });
    expect(overflow.docScrollWidth).toBe(overflow.viewportWidth);
    expect(overflow.drawerScrollWidth).toBeLessThanOrEqual(overflow.drawerClientWidth);
    expect(overflow.bodyScrollWidth).toBeLessThanOrEqual(overflow.bodyClientWidth);

    // Internal scrolling accommodates reduced height (e.g., on-screen keyboard open)
    await page.setViewportSize({ width: viewport.width, height: 420 });
    const scrollMetrics = await page.evaluate(() => {
      const body = document.querySelector('#options-drawer-body');
      return {
        scrollHeight: body.scrollHeight,
        clientHeight: body.clientHeight,
        overflowY: getComputedStyle(body).overflowY,
      };
    });
    expect(['auto', 'scroll']).toContain(scrollMetrics.overflowY);
    expect(scrollMetrics.scrollHeight).toBeGreaterThan(scrollMetrics.clientHeight);
    await drawer.locator('.legend').scrollIntoViewIfNeeded();
    await expect(drawer.locator('.legend')).toBeVisible();
    await page.setViewportSize(viewport);

    // Space on Clear button activates Clear instead of drawing behind the drawer
    await drawer.locator('#clear-checker').scrollIntoViewIfNeeded();
    await drawer.locator('#clear-checker').focus();
    await page.keyboard.press('Space');
    await expect(checkerInput).toHaveValue('');
    await expect(drawer.locator('.check-result')).toHaveCount(0);
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
  });

  test(`shakes the bag from the Options Drawer and displays the toast above at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openGame(page);

    await page.locator('#draw-button').click();
    await page.clock.fastForward(1000);

    const trigger = page.getByRole('button', { name: 'Options' });
    const drawer = page.getByRole('dialog', { name: 'Options' });
    await trigger.click();
    await expect(drawer).toBeVisible();

    await drawer.locator('#shake-button').scrollIntoViewIfNeeded();
    await drawer.locator('#shake-button').focus();
    await page.keyboard.press('Space');

    await expect(drawer).toBeHidden();
    await expect(page.locator('#options-backdrop')).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => document.querySelector('.page-shell').inert)).toBe(false);
    await expect(page.locator('#toast')).toBeVisible();
    await expect(page.locator('#toast-message')).toHaveText('The bag has been shaken.');
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
    await page.locator('#toast').evaluate(
      (el) => Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );

    await expectCenterHitTarget(page, '#toast', 'toast');
    const toastMetrics = await page.evaluate(() => {
      const toast = document.querySelector('#toast');
      const rect = toast.getBoundingClientRect();
      const closeBtn = document.querySelector('#toast-close');
      return {
        left: rect.left,
        right: rect.right,
        bottom: rect.bottom,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        toastZ: Number(getComputedStyle(toast).zIndex),
        drawerZ: Number(getComputedStyle(document.querySelector('#options-drawer')).zIndex),
        closeColor: getComputedStyle(closeBtn).color,
      };
    });
    expect(toastMetrics.toastZ).toBeGreaterThan(toastMetrics.drawerZ);
    expect(toastMetrics.left).toBeGreaterThanOrEqual(8);
    expect(toastMetrics.right).toBeLessThanOrEqual(toastMetrics.viewportWidth - 8);
    expect(toastMetrics.bottom).toBeLessThanOrEqual(toastMetrics.viewportHeight - 8);
    expect(toastMetrics.closeColor).not.toBe('rgb(22, 28, 42)');

    await page.locator('#toast-close').click();
    await expect(page.locator('#toast')).toBeHidden();
  });

  test(`handles Reset dialog confirmation and cancellation inside the Options Drawer at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openGame(page);

    await page.locator('#draw-button').click();
    await page.clock.fastForward(1000);

    const trigger = page.getByRole('button', { name: 'Options' });
    const drawer = page.getByRole('dialog', { name: 'Options' });
    const resetDialog = page.locator('#reset-dialog');

    await trigger.click();
    await expect(drawer).toBeVisible();
    await drawer.locator('#reset-button').scrollIntoViewIfNeeded();
    await drawer.locator('#reset-button').focus();
    await page.keyboard.press('Space');

    await expect(resetDialog).toBeVisible();
    expect(await resetDialog.evaluate((dialog) => dialog.matches(':modal'))).toBe(true);
    await expectCenterHitTarget(page, '#reset-dialog', 'reset-dialog');

    // Space activates focused Cancel button instead of drawing
    await page.keyboard.press('Space');
    await expect(resetDialog).toBeHidden();
    await expect(drawer).toBeVisible();
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
    await expect(drawer.locator('#reset-button')).toBeFocused();

    // Cancel button keeps drawer open, preserves game, and returns focus to Reset button
    await drawer.locator('#reset-button').click();
    await expect(resetDialog).toBeVisible();
    await resetDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(resetDialog).toBeHidden();
    await expect(drawer).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
    await expect(drawer.locator('#reset-button')).toBeFocused();

    // Escape closes only the reset dialog and leaves the drawer open
    await drawer.locator('#reset-button').click();
    await expect(resetDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(resetDialog).toBeHidden();
    await expect(drawer).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(1);
    await expect(drawer.locator('#reset-button')).toBeFocused();

    // Confirm closes drawer, clears board and storage, and restores focus to Options trigger
    await drawer.locator('#reset-button').click();
    await expect(resetDialog).toBeVisible();
    await resetDialog.getByRole('button', { name: 'Clear everything' }).click();
    await expect(resetDialog).toBeHidden();
    await expect(drawer).toBeHidden();
    await expect(page.locator('#options-backdrop')).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => document.querySelector('.page-shell').inert)).toBe(false);
    await expect(page.locator('.number-cell.is-drawn')).toHaveCount(0);
    await expect(page.locator('#remaining-label')).toHaveText('90 remaining');
    await expect(page.locator('#latest-number')).toHaveText('—');
    expect(await page.evaluate(() => localStorage.getItem('loto-game'))).toBeNull();
  });
}

test('resizing from smartphone width with the Options Drawer open resets to Tablet / Desktop Layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openGame(page);
  await page.locator('#draw-button').click();

  const trigger = page.getByRole('button', { name: 'Options' });
  await trigger.click();
  await expect(page.locator('#options-drawer')).toBeVisible();
  await expect(page.locator('#options-backdrop')).toBeVisible();

  await page.setViewportSize({ width: 768, height: 1024 });

  await expect(page.locator('#options-drawer')).toBeHidden();
  await expect(page.locator('#options-backdrop')).toBeHidden();
  await expect(page.locator('#options-trigger')).toBeHidden();
  await expect(page.locator('#options-trigger')).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.querySelector('.page-shell').inert)).toBe(false);
  await expect(page.locator('.intro .progress-summary')).toBeVisible();
  await expect(page.locator('.draw-controls .secondary-actions')).toBeVisible();
  await expect(page.locator('.control-panel .recent-section')).toBeVisible();
  await expect(page.locator('.control-panel .checker')).toBeVisible();
  await expect(page.locator('.board-header .legend')).toBeVisible();
  await expect(page.locator('#progress-label')).toHaveText('1 drawn out of 90');

  const panelOrder = await page.evaluate(() => ({
    controlChildren: Array.from(document.querySelector('.control-panel').children)
      .map((el) => el.classList[0]),
    drawControlsChildren: Array.from(document.querySelector('.draw-controls').children)
      .map((el) => el.id || el.classList[0]),
  }));
  expect(panelOrder.controlChildren).toEqual([
    'latest-card',
    'draw-controls',
    'recent-section',
    'checker',
  ]);
  expect(panelOrder.drawControlsChildren).toEqual([
    'draw-button',
    'options-trigger',
    'shortcut-hint',
    'secondary-actions',
  ]);

  await expectNoDuplicateIds(page);

  // Returning to smartphone width keeps the drawer closed until reopened
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#options-drawer')).toBeHidden();
  await expect(page.locator('#options-backdrop')).toBeHidden();
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('translates the Options trigger, drawer heading, and close button across all four languages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openGame(page);

  const cases = [
    { locale: 'en', label: 'Options', closeLabel: 'Close' },
    { locale: 'fr', label: 'Options', closeLabel: 'Fermer' },
    { locale: 'de', label: 'Optionen', closeLabel: 'Schließen' },
    { locale: 'it', label: 'Opzioni', closeLabel: 'Chiudi' },
  ];

  for (const { locale, label, closeLabel } of cases) {
    await page.locator('#language-select').selectOption(locale);
    const trigger = page.locator('#options-trigger');
    await expect(trigger).toHaveText(label);
    await trigger.click();

    const drawer = page.getByRole('dialog', { name: label });
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('#options-drawer-title')).toHaveText(label);
    await expect(drawer.locator('#options-close')).toHaveAttribute('aria-label', closeLabel);
    await drawer.locator('#options-close').click();
    await expect(drawer).toBeHidden();
  }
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
