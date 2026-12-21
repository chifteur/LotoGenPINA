import { checkNumbers } from './checker.js';
import { createLotoGame } from './game.js';
import { resolveLanguage, translate } from './i18n.js';
import {
  clearGameSnapshot,
  loadGameSnapshot,
  saveGameSnapshot,
} from './persistence.js';

const LANGUAGE_STORAGE_KEY = 'loto-language';
const SMARTPHONE_QUERY = '(max-width: 767px)';
const TOAST_DURATION_MS = 5000;
const ANIMATION_DURATION_MS = 1500;
const ALL_NUMBERS = Array.from({ length: 90 }, (_, index) => index + 1);
const clockNow = () => Date.now();

const elements = {
  pageShell: document.querySelector('.page-shell'),
  board: document.querySelector('#number-board'),
  drawButton: document.querySelector('#draw-button'),
  drawProgress: document.querySelector('#draw-progress'),
  shakeButton: document.querySelector('#shake-button'),
  resetButton: document.querySelector('#reset-button'),
  latestNumber: document.querySelector('#latest-number'),
  latestCaption: document.querySelector('#latest-caption'),
  progress: document.querySelector('#progress-label'),
  remaining: document.querySelector('#remaining-label'),
  recentList: document.querySelector('#recent-list'),
  recentEmpty: document.querySelector('#recent-empty'),
  checkerForm: document.querySelector('#checker-form'),
  checkerInput: document.querySelector('#checker-input'),
  clearChecker: document.querySelector('#clear-checker'),
  checkerError: document.querySelector('#checker-error'),
  checkResults: document.querySelector('#check-results'),
  languageSelect: document.querySelector('#language-select'),
  toast: document.querySelector('#toast'),
  toastMessage: document.querySelector('#toast-message'),
  toastProgress: document.querySelector('#toast-progress'),
  toastClose: document.querySelector('#toast-close'),
  resetDialog: document.querySelector('#reset-dialog'),
  confirmReset: document.querySelector('#confirm-reset'),
  optionsTrigger: document.querySelector('#options-trigger'),
  optionsBackdrop: document.querySelector('#options-backdrop'),
  optionsDrawer: document.querySelector('#options-drawer'),
  optionsClose: document.querySelector('#options-close'),
  announcer: document.querySelector('#announcer'),
};

const smartphoneMedia = window.matchMedia(SMARTPHONE_QUERY);
const drawerRelocations = [
  {
    element: document.querySelector('.progress-summary'),
    slot: document.querySelector('[data-drawer-slot="progress"]'),
  },
  {
    element: document.querySelector('.secondary-actions'),
    slot: document.querySelector('[data-drawer-slot="actions"]'),
  },
  {
    element: document.querySelector('.recent-section'),
    slot: document.querySelector('[data-drawer-slot="recent"]'),
  },
  {
    element: document.querySelector('.checker'),
    slot: document.querySelector('[data-drawer-slot="checker"]'),
  },
  {
    element: document.querySelector('.legend'),
    slot: document.querySelector('[data-drawer-slot="legend"]'),
  },
].map(({ element, slot }) => {
  const anchor = document.createComment('drawer-anchor');
  element.parentNode.insertBefore(anchor, element);
  return { element, slot, anchor };
});

const game = createLotoGame();
let language = loadLanguage();
let toastTimer = null;
let animationTimer = null;
let cooldownTimer = null;
let cooldownBoundaryTimer = null;
let visibleToastKey = null;
restoreGame();

function loadLanguage() {
  try {
    return resolveLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch (error) {
    console.warn('The saved language could not be read.', error);
    return 'en';
  }
}

function saveLanguage(locale) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
  } catch (error) {
    console.warn('The selected language could not be saved.', error);
  }
}

function persistGame() {
  const cooldownRemaining = Math.max(0, game.nextDrawAt - clockNow());
  try {
    saveGameSnapshot(localStorage, game, Date.now(), cooldownRemaining);
  } catch (error) {
    console.warn('The current game could not be saved.', error);
  }
}

function restoreGame() {
  try {
    const snapshot = loadGameSnapshot(localStorage);
    if (!snapshot) return;

    game.restore({
      drawnNumbers: snapshot.drawn,
      recentHistory: snapshot.history,
      cooldownRemaining: Math.max(
        0,
        snapshot.cooldownRemaining - (Date.now() - snapshot.savedAt),
      ),
      now: clockNow(),
    });
    game.shake();
  } catch (error) {
    console.warn('The saved game is invalid and will be ignored.', error);
    try {
      clearGameSnapshot(localStorage);
    } catch (clearError) {
      console.warn('The invalid saved game could not be removed.', clearError);
    }
    game.reset();
  }
}

function t(key, values) {
  return translate(language, key, values);
}

function buildBoard() {
  const fragment = document.createDocumentFragment();

  for (const number of ALL_NUMBERS) {
    const cell = document.createElement('li');
    cell.className = 'number-cell';
    cell.dataset.number = String(number);
    cell.textContent = number;
    fragment.append(cell);
  }

  elements.board.replaceChildren(fragment);
}

function applyTranslations() {
  document.documentElement.lang = language;
  document.title = t('pageTitle');
  elements.languageSelect.value = language;

  document.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });

  document.querySelectorAll('[data-i18n-aria]').forEach((element) => {
    element.setAttribute('aria-label', t(element.dataset.i18nAria));
  });

  elements.checkerInput.placeholder = t('checkerPlaceholder');
  elements.checkerInput.setAttribute('aria-label', t('checkerTitle'));
  elements.languageSelect.setAttribute('aria-label', t('language'));
  elements.toastClose.setAttribute('aria-label', t('dismiss'));
  elements.optionsClose.setAttribute('aria-label', t('dismiss'));
  elements.clearChecker.setAttribute('aria-label', t('clearNumbers'));

  if (visibleToastKey) {
    elements.toastMessage.textContent = t(visibleToastKey);
  }
}

function renderBoard() {
  const drawn = game.drawn;
  const latest = game.latest;

  elements.board.querySelectorAll('.number-cell').forEach((cell) => {
    const number = Number(cell.dataset.number);
    const isDrawn = drawn.has(number);
    const isLatest = number === latest;

    cell.classList.toggle('is-drawn', isDrawn);
    cell.classList.toggle('is-latest', isLatest);
    cell.setAttribute('aria-label', t(
      isDrawn ? 'numberDrawn' : 'numberNotDrawn',
      { number },
    ));
  });
}

function renderSummary() {
  const drawnCount = game.drawn.size;
  elements.progress.textContent = t('gameProgress', { drawn: drawnCount });
  elements.remaining.textContent = t('remaining', { remaining: game.remaining });
}

function renderLatest() {
  const latest = game.latest;
  elements.latestNumber.textContent = latest ?? '—';
  elements.latestCaption.textContent = latest === null
    ? t('noNumber')
    : t('drawnLegend');
}

function renderRecent() {
  elements.recentList.replaceChildren();
  elements.recentEmpty.hidden = game.history.length > 0;

  for (const number of game.history) {
    const item = document.createElement('li');
    item.textContent = number;
    item.setAttribute('aria-label', t('numberDrawn', { number }));
    elements.recentList.append(item);
  }
}

function renderDrawControl(now = clockNow()) {
  if (game.remaining === 0) {
    elements.drawButton.disabled = true;
    elements.drawButton.classList.remove('is-cooling-down');
    elements.drawButton.querySelector('[data-i18n]').textContent = t('allDrawn');
    return;
  }

  const retryIn = Math.max(0, game.nextDrawAt - now);
  elements.drawButton.disabled = retryIn > 0;
  elements.drawButton.classList.toggle('is-cooling-down', retryIn > 0);

  const label = elements.drawButton.querySelector('[data-i18n]');
  label.textContent = retryIn > 0
    ? t('cooldown', { seconds: Math.ceil(retryIn / 1000) })
    : t('draw');
}

function renderChecker() {
  const input = elements.checkerInput.value;
  elements.clearChecker.hidden = input.length === 0;
  elements.checkResults.replaceChildren();
  elements.checkerError.textContent = '';
  elements.checkerInput.removeAttribute('aria-invalid');

  if (input.trim() === '') {
    return;
  }

  const result = checkNumbers(input, game.drawn);
  if (result.error) {
    const errorKeys = {
      empty: 'checkerErrorEmpty',
      emptyToken: 'checkerErrorEmptyToken',
      invalid: 'checkerErrorInvalid',
      range: 'checkerErrorRange',
    };
    elements.checkerError.textContent = t(errorKeys[result.error]);
    elements.checkerInput.setAttribute('aria-invalid', 'true');
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const item of result.results) {
    const card = document.createElement('div');
    const status = item.drawn ? 'checkerDrawn' : 'checkerNotDrawn';
    card.className = `check-result${item.drawn ? ' is-drawn' : ''}`;

    const number = document.createElement('strong');
    number.textContent = item.number;

    const label = document.createElement('span');
    label.textContent = t(status);

    card.setAttribute('aria-label', t(
      item.drawn ? 'numberDrawn' : 'numberNotDrawn',
      { number: item.number },
    ));
    card.append(number, label);
    fragment.append(card);
  }

  elements.checkResults.setAttribute('aria-label', t('checkResults'));
  elements.checkResults.append(fragment);
}

function render() {
  renderBoard();
  renderSummary();
  renderLatest();
  renderRecent();
  renderDrawControl();
  renderChecker();
}

function announce(message) {
  elements.announcer.textContent = '';
  requestAnimationFrame(() => {
    elements.announcer.textContent = message;
  });
}

function animateLatest(number) {
  const cell = elements.board.querySelector(`[data-number="${number}"]`);
  window.clearTimeout(animationTimer);
  elements.latestNumber.classList.remove('new-number');
  elements.board.querySelectorAll('.animate-draw').forEach((animatedCell) => {
    animatedCell.classList.remove('animate-draw');
  });

  // Force the browser to commit the removed animation state before restarting it.
  void elements.latestNumber.offsetWidth;
  if (cell) {
    void cell.offsetWidth;
  }

  elements.latestNumber.classList.add('new-number');
  cell?.classList.add('animate-draw');

  animationTimer = window.setTimeout(() => {
    elements.latestNumber.classList.remove('new-number');
    cell?.classList.remove('animate-draw');
  }, ANIMATION_DURATION_MS);
}

function updateCooldown() {
  renderDrawControl();
  if (game.nextDrawAt <= clockNow() && cooldownTimer !== null) {
    window.clearInterval(cooldownTimer);
    window.clearTimeout(cooldownBoundaryTimer);
    cooldownTimer = null;
    cooldownBoundaryTimer = null;
  }
}

function startCooldownTimer() {
  window.clearInterval(cooldownTimer);
  window.clearTimeout(cooldownBoundaryTimer);
  elements.drawProgress.style.animationDelay = '0s';
  cooldownTimer = window.setInterval(updateCooldown, 50);
  cooldownBoundaryTimer = window.setTimeout(
    updateCooldown,
    Math.max(0, game.nextDrawAt - clockNow()),
  );
  updateCooldown();
  elements.drawProgress.style.animationDelay = `${-Math.max(
    0,
    1000 - (game.nextDrawAt - clockNow()),
  )}ms`;
}

function drawNumber() {
  const result = game.draw(clockNow());
  renderDrawControl();

  if (result.status === 'cooldown') {
    return;
  }

  if (result.status === 'complete') {
    announce(t('allDrawn'));
    return;
  }

  render();
  animateLatest(result.number);
  persistGame();
  startCooldownTimer();
  announce(t('drawnAnnouncement', {
    number: result.number,
    remaining: game.remaining,
  }));
}

function hideToast() {
  window.clearTimeout(toastTimer);
  toastTimer = null;
  visibleToastKey = null;
  elements.toastProgress.classList.remove('is-running');
  elements.toast.hidden = true;
}

function showToast(key) {
  window.clearTimeout(toastTimer);
  visibleToastKey = key;
  elements.toastMessage.textContent = t(key);
  elements.toast.hidden = false;
  elements.toastProgress.classList.remove('is-running');
  void elements.toastProgress.offsetWidth;
  elements.toastProgress.classList.add('is-running');
  toastTimer = window.setTimeout(hideToast, TOAST_DURATION_MS);
}

function resetGame() {
  window.clearTimeout(animationTimer);
  window.clearInterval(cooldownTimer);
  window.clearTimeout(cooldownBoundaryTimer);
  animationTimer = null;
  cooldownTimer = null;
  cooldownBoundaryTimer = null;
  hideToast();
  game.reset();
  try {
    clearGameSnapshot(localStorage);
  } catch (error) {
    console.warn('The saved game could not be cleared.', error);
  }
  elements.checkerInput.value = '';
  render();
  announce(t('resetAnnouncement'));
}

function openResetDialog() {
  if (!elements.resetDialog.open) {
    elements.resetDialog.showModal();
    elements.resetDialog.querySelector('[value="cancel"]').focus();
  }
}

function openOptionsDrawer() {
  if (!smartphoneMedia.matches) return;
  elements.pageShell.inert = true;
  elements.optionsBackdrop.hidden = false;
  elements.optionsDrawer.hidden = false;
  elements.optionsTrigger.setAttribute('aria-expanded', 'true');
  elements.optionsClose.focus();
}

function closeOptionsDrawer({ restoreFocus = true } = {}) {
  if (elements.optionsDrawer.hidden) return;
  elements.pageShell.inert = false;
  elements.optionsBackdrop.hidden = true;
  elements.optionsDrawer.hidden = true;
  elements.optionsTrigger.setAttribute('aria-expanded', 'false');
  if (restoreFocus && smartphoneMedia.matches) {
    elements.optionsTrigger.focus();
  }
}

function syncOptionsDrawerPlacement() {
  if (smartphoneMedia.matches) {
    for (const { element, slot } of drawerRelocations) {
      if (element.parentNode !== slot) {
        slot.append(element);
      }
    }
    return;
  }

  closeOptionsDrawer({ restoreFocus: false });
  for (const { element, anchor } of drawerRelocations) {
    if (element.previousSibling !== anchor) {
      anchor.after(element);
    }
  }
}

elements.drawButton.addEventListener('click', drawNumber);
elements.optionsTrigger.addEventListener('click', openOptionsDrawer);
elements.optionsClose.addEventListener('click', () => {
  closeOptionsDrawer();
});
elements.optionsBackdrop.addEventListener('click', () => {
  closeOptionsDrawer();
});
elements.shakeButton.addEventListener('click', () => {
  game.shake();
  persistGame();
  closeOptionsDrawer();
  showToast('bagShaken');
});
elements.resetButton.addEventListener('click', openResetDialog);
elements.confirmReset.addEventListener('click', () => {
  resetGame();
  closeOptionsDrawer();
});
elements.toastClose.addEventListener('click', hideToast);
elements.checkerInput.addEventListener('input', renderChecker);
elements.clearChecker.addEventListener('click', () => {
  elements.checkerInput.value = '';
  renderChecker();
  elements.checkerInput.focus();
});
elements.checkerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  renderChecker();
});
elements.languageSelect.addEventListener('change', (event) => {
  language = resolveLanguage(event.target.value);
  saveLanguage(language);
  applyTranslations();
  render();
});
elements.resetDialog.addEventListener('close', () => {
  if (!smartphoneMedia.matches || !elements.optionsDrawer.hidden) {
    elements.resetButton.focus();
  } else {
    elements.optionsTrigger.focus();
  }
});

document.addEventListener('keydown', (event) => {
  if (
    event.key === 'Escape'
    && !elements.optionsDrawer.hidden
    && !elements.resetDialog.open
  ) {
    event.preventDefault();
    closeOptionsDrawer();
    return;
  }

  if (
    event.code !== 'Space'
    || event.repeat
    || event.altKey
    || event.ctrlKey
    || event.metaKey
    || event.shiftKey
    || !elements.optionsDrawer.hidden
    || elements.resetDialog.open
  ) {
    return;
  }

  event.preventDefault();
  drawNumber();
}, true);

buildBoard();
if (game.drawn.size > 0 && game.nextDrawAt > clockNow()) {
  startCooldownTimer();
}
syncOptionsDrawerPlacement();
applyTranslations();
render();

smartphoneMedia.addEventListener('change', syncOptionsDrawerPlacement);
window.addEventListener('focus', updateCooldown);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    updateCooldown();
  }
});
