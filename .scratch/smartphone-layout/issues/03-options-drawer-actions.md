# 03: Interactive controls inside the Options Drawer (Number Checker, Shake, Reset)

**What to build:** Place the remaining interactive secondary controls — **Number Checker**, **Shake the bag**, and **Reset** — inside the **Options Drawer** in the **Smartphone Layout** using the existing singleton DOM elements wired to existing game logic (no duplicate IDs or parallel state machines). Ensure visual layering keeps the shake toast and reset confirmation dialog cleanly above the drawer and its backdrop. Triggering **Shake the bag** inside the drawer closes the drawer so the confirmation toast and **Draw Board** are immediately visible. Triggering **Reset** opens the confirmation dialog above the drawer; cancelling keeps both the active game and the drawer open, while confirming clears the game and closes the drawer.

**Blocked by:** 02: Options Drawer shell, translations, read-only info, and dismissal

**Status:** resolved

- [x] **Number Checker** (input, validation error, clear button, live results) is fully usable inside the **Options Drawer** on smartphone without altering the game or overflowing horizontally, with internal scroll accommodating an on-screen keyboard.
- [x] **Shake the bag** and **Reset** remain single DOM controls wired to the existing handlers and appear normally in the **Tablet / Desktop Layout** (`>= 768px`).
- [x] Toast notifications and the reset confirmation dialog render above the **Options Drawer** and its dimmed backdrop (`z-index` layering).
- [x] Tapping **Shake the bag** inside the drawer closes the drawer and displays the shake confirmation toast on the main screen.
- [x] Tapping **Reset** inside the drawer opens the confirmation dialog above the drawer; cancelling leaves drawn numbers intact and keeps the drawer open; confirming clears the game and closes the drawer to reveal the empty **Draw Board**.
- [x] Pressing `Escape` closes the reset dialog first (not the underlying drawer) when the dialog is open, and `Space` draw shortcut remains disabled while the reset dialog is open.
- [x] Full Playwright suite (`npm run test:ui`) and unit suite (`npm test`) pass across all smartphone (`360×740`, `375×667`, `390×844`, `430×932`), tablet (`768×1024`), and desktop (`1024×768` → `1920×1301`) viewports with zero console or network errors.

## Resolution

Implemented in `f215c4f` and refined in `bf492c4` (restored focus to `#options-trigger` after Shake and confirmed Reset, grouped shared drawer panel CSS, split Playwright tests) on `feat/smartphone-layout`.
