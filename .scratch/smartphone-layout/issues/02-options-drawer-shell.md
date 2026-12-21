# 02: Options Drawer shell, translations, read-only info, and dismissal

**What to build:** Add the collapsible bottom-sheet **Options Drawer** for the **Smartphone Layout**, triggered by an **Options** button below the primary draw button (hidden on `>= 768px`). Translate the new `options` key across all four supported languages (`en`, `fr`, `de`, `it`) and reuse the existing `dismiss` key for the close button. The drawer starts closed, opens over a dimmed backdrop with internal vertical scrolling, respects `prefers-reduced-motion` and safe-area bottom inset spacing, and exposes proper accessible state (`aria-expanded`, dialog/region labeling). Display game progress, the **Draw Board** color legend, and **Recent Draws** inside the drawer using the existing singleton DOM elements (no duplicated controls). Support closing via the `×` button, clicking/tapping the dimmed backdrop, pressing `Escape` (when the reset dialog is not open), and automatic close/reset when the viewport widens to `>= 768px`.

**Blocked by:** 01: Baseline non-regression (768×1024) and single-screen Smartphone Layout

**Status:** resolved

- [x] Dictionary key `options` is added in English (`Options`), French (`Options`), German (`Optionen`), and Italian (`Opzioni`), and the existing i18n unit test suite passes.
- [x] The **Options** trigger renders below the draw button in the **Smartphone Layout** (keeping the main screen single-viewport with zero scroll across `360×740`, `375×667`, `390×844`, and `430×932`) and is not visible at `>= 768px` (including `768×1024`).
- [x] The **Options Drawer** starts closed by default and opens as a bottom sheet over a dimmed backdrop with internal vertical scrolling and `prefers-reduced-motion` / safe-area bottom inset support.
- [x] Game progress pills, the **Draw Board** color legend, and **Recent Draws** are visible and live-updated inside the open **Options Drawer** without duplicating DOM controls.
- [x] The **Options Drawer** closes via its `×` button (labeled with `dismiss`), tapping the dimmed backdrop, and pressing `Escape`.
- [x] Resizing the viewport from smartphone width (`<= 767px`) with the drawer open to tablet/desktop width (`>= 768px`) automatically closes and resets the drawer so no backdrop remains and the **Tablet / Desktop Layout** renders normally.
- [x] Playwright verifies opening/closing, read-only drawer contents, resize recovery, and translated **Options** labels across all four languages.

## Resolution

Implemented in `f9d303a` and refined in `bf492c4` (added `viewport-fit=cover`, `.page-shell.inert`, `Space` guard, removed decorative handle, renamed `syncOptionsDrawerPlacement`) on `feat/smartphone-layout`.
