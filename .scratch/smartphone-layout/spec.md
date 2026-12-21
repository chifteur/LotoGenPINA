# Smartphone Layout with Options Drawer

Status: ready-for-agent

## Problem Statement

Players and hosts opening LotoGenPINA on a portrait smartphone currently face a desktop-oriented layout with a minimum page width of `768px`, causing horizontal overflow, unreadable proportions, and awkward navigation. They need a single-screen smartphone experience focused on drawing numbers and reading the **Draw Board**, while keeping every existing feature accessible and guaranteeing that the **Tablet / Desktop Layout** is completely unaffected.

## Solution

Introduce a dedicated **Smartphone Layout** active only on narrow viewports (`max-width: 767px`, per ADR-0001). On portrait phones, the main screen fits cleanly within a single viewport without scrolling, presenting:

1. A compact header with the existing brand mark and title (`Lotto`) and a compact language `<select>` control.
2. A horizontal **Latest Number** banner showing the label on the left and the active number in a prominent rounded square badge on the right.
3. The **Draw Board** card showing its title and all 90 numbers arranged as circular tokens in 10 columns × 9 rows using the existing application color palette and accessible state cues.
4. A full-width primary draw button at the bottom with the existing cooldown progress indicator.
5. An **Options** trigger at the bottom that opens a collapsible bottom sheet (**Options Drawer**).

The **Options Drawer** starts closed and houses every secondary control removed from the main screen: game progress pills, **Shake the bag**, **Reset**, **Recent Draws**, **Number Checker**, and the color legend. Introductory marketing copy and keyboard `Space` hints are hidden in the **Smartphone Layout**. The **Tablet / Desktop Layout** (`>= 768px`) remains completely untouched.

## User Stories

1. As a host using a portrait smartphone, I want the entire main game screen to fit within one viewport without horizontal or vertical scrolling, so that I can draw numbers and read the **Draw Board** at a glance without panning or scrolling.
2. As a host using a portrait smartphone, I want to keep the existing `Lotto` brand mark and title in a compact top header, so that the application identity stays consistent across devices.
3. As a multilingual host using a portrait smartphone, I want a compact native language selector supporting English, French, German, and Italian (without the redundant `"Language"` label text), so that I can switch languages quickly while keeping the header compact and screen-reader accessible.
4. As a host using a portrait smartphone, I want the **Latest Number** displayed in a horizontal banner with the label on the left and the active number in a large rounded square badge on the right, so that players across the table can read the last drawn number immediately.
5. As a host using a portrait smartphone, I want the **Latest Number** animation to still play when a new number is drawn, so that each draw has clear visual feedback.
6. As a host using a portrait smartphone, I want the **Draw Board** to display only its title (without its descriptive sentence) above the grid, so that maximum vertical space is reserved for the 90 numbers.
7. As a host using a portrait smartphone, I want all 90 numbers arranged in 10 columns × 9 rows as circular tokens, so that classic decade rows remain aligned with no orphan row while matching the compact token feel of the design.
8. As a host using a portrait smartphone, I want drawn, latest, and undrawn tokens to keep the existing application color palette (`#466ff0` drawn, `#cfe874` latest draw, white undrawn), so that visual states stay consistent with the **Tablet / Desktop Layout**.
9. As a color-blind player viewing a smartphone screen, I want drawn and latest tokens to retain distinct contrast and visual state markers beyond color alone, so that I can reliably distinguish drawn, latest, and undrawn numbers.
10. As a host using a portrait smartphone, I want a full-width primary draw button positioned near the bottom below the **Draw Board**, so that I can trigger draws comfortably with one thumb.
11. As a host using a portrait smartphone, I want the draw button to preserve the existing one-second cooldown lock and progress bar animation, so that rapid taps cannot accidentally draw multiple numbers.
12. As a host using a portrait smartphone, I want introductory marketing text (`eyebrow`, main `h1`, and intro paragraph) and keyboard `Space` hints hidden, so that non-touch guidance does not clutter the narrow screen.
13. As a host using a portrait smartphone, I want an **Options** trigger button below the draw button, so that I can reach secondary controls without sacrificing space on the main screen.
14. As a host using a portrait smartphone, I want the **Options Drawer** to start closed by default, so that the main screen stays focused on drawing numbers when the app opens.
15. As a host using a portrait smartphone, I want the **Options Drawer** to slide up from the bottom over a dimmed backdrop with internal vertical scrolling, so that I can use every control comfortably even when the on-screen numeric keyboard is open.
16. As a host using a portrait smartphone, I want the **Options Drawer** to display game progress (drawn count and remaining count), so that I can check how far along the game is.
17. As a host using a portrait smartphone, I want the **Options Drawer** to display the **Draw Board** color legend, so that players can confirm what each token color means.
18. As a host using a portrait smartphone, I want the **Options Drawer** to display **Recent Draws**, so that I can quickly verify the last few numbers called.
19. As a host using a portrait smartphone, I want to use the **Number Checker** inside the **Options Drawer** with live comma-separated validation and clear button, so that I can verify player cards without leaving the app or altering the game.
20. As a host using a portrait smartphone, I want to trigger **Shake the bag** from inside the **Options Drawer** and have the drawer close automatically while the confirmation toast appears above, so that I immediately see confirmation on the main screen.
21. As a host using a portrait smartphone, I want to trigger **Reset** from inside the **Options Drawer** and see the confirmation dialog above the drawer, so that accidental resets remain prevented.
22. As a host using a portrait smartphone, I want confirming **Reset** to clear the game and close the **Options Drawer**, so that I immediately return to the fresh empty **Draw Board**.
23. As a host using a portrait smartphone, I want cancelling **Reset** to leave both the active game and the **Options Drawer** open, so that I do not lose my place if I tapped reset by mistake.
24. As a host using a portrait smartphone, I want to close the **Options Drawer** via its close (`×`) button, tapping the dimmed backdrop, or pressing `Escape`, so that dismissing it feels effortless and natural.
25. As a host using a smartphone with a software/hardware keyboard or screen reader, I want the **Options** trigger and close button to have proper accessible labels and translated text in English, French, German, and Italian, so that the drawer is usable in every supported language.
26. As a user resizing the browser window from smartphone width (`<= 767px`) to tablet/desktop width (`>= 768px`) while the **Options Drawer** is open, I want the drawer to close and reset automatically, so that no dimmed backdrop remains and every control appears normally in the **Tablet / Desktop Layout**.
27. As a tablet or desktop user (`>= 768px`), I want the **Tablet / Desktop Layout** — including portrait tablet (`768×1024`) through widescreen desktop (`1920×1301`) — to remain visually and functionally identical with no **Options Drawer** trigger shown, so that existing sessions and ergonomics are never degraded.
28. As a user with reduced-motion preferences enabled, I want the **Options Drawer** transitions to respect reduced motion, so that the interface remains comfortable to use.

## Implementation Decisions

- **Viewport isolation (ADR-0001)**: All **Smartphone Layout** CSS rules, including lifting the `768px` minimum body width, live exclusively inside `@media (max-width: 767px)`. No rule active at `min-width: 768px` may change behavior or spacing.
- **No duplicate interactive controls**: Existing singleton game controls (brand, language `<select>`, **Latest Number**, draw button, progress summary, **Shake the bag**, **Reset**, **Recent Draws**, **Number Checker**, **Draw Board**, legend) remain single DOM elements wired to the existing game logic. No duplicate IDs or parallel state machines are introduced.
- **Single-screen portrait structure**: Under `max-width: 767px`, the page rearranges existing sections into a compact vertical flex/grid stack fitting within `100dvh`/`100vh` (tuned so even compact `375×667` and `360×740` screens fit without scroll) with horizontal overflow strictly prevented.
- **Board grid & palette**: On smartphone, the **Draw Board** retains 10 columns × 9 rows with circular tokens (`border-radius: 50%`), preserving the existing palette (`#466ff0`, `#cfe874`, white) and accessible drawn/latest state indicators (e.g., compact checkmark/ring and strong contrast).
- **Header & language picker**: Preserve the existing brand mark/title and `<select>` element; hide the visible `"Language"` label text visually on smartphone while retaining its accessible label (`aria-label`).
- **Options Drawer behavior**:
  - Bottom-sheet overlay hidden/neutralized on `>= 768px` and closed by default on `<= 767px`.
  - Contains the game progress summary, **Shake the bag**, **Reset**, **Recent Draws**, **Number Checker**, and the **Draw Board** legend when open on smartphone.
  - Opens via an explicit **Options** button below the draw button; closes via its `×` button, backdrop click, `Escape` key, **Shake the bag**, confirmed **Reset**, and viewport resize to `>= 768px`.
  - Uses `aria-expanded` / accessible dialog or region semantics so assistive technology tracks open state cleanly.
  - Layering (`z-index`) guarantees that the shake toast and reset confirmation dialog always render above the drawer and its backdrop.
  - Space-key draw shortcut remains disabled while the reset dialog is open; `Escape` closes the drawer cleanly when the reset dialog is not open.
  - Respects `prefers-reduced-motion: reduce` and safe-area bottom inset spacing.
- **Internationalization**: Add a single new dictionary key `options` across all four supported locales (`en`: `Options`, `fr`: `Options`, `de`: `Optionen`, `it`: `Opzioni`). Reuse the existing `dismiss` key (`Close` / `Fermer` / `Schließen` / `Chiudi`) for the drawer close button label.
- **Zero-dependency constraint preserved**: Pure HTML, CSS, and vanilla ES modules; no runtime dependencies, no build step, GitHub Pages static deployment unchanged, `localStorage` 24-hour persistence unchanged.

## Testing Decisions

- **Good test criteria**: Assert only user-observable behavior (viewport fit, element visibility, layout geometry, interactions, translated labels, focus/dismissal, state persistence, zero console/network errors) rather than internal CSS class names or DOM restructuring details.
- **Primary seam — Browser UI tests (Playwright, `npm run test:ui`)**:
  - Prior art: existing viewport fit and interaction suite covering `1024×768`, `1280×900`, `1920×1080`, `1920×1300`, and `1920×1301`.
  - Keep all existing desktop/tablet tests passing without weakening assertions.
  - Add a **Tablet portrait non-regression** test at `768×1024` verifying the **Options Drawer** trigger is not visible and all existing controls render cleanly with zero horizontal overflow.
  - Add **Smartphone Layout** tests across `360×740`, `375×667`, `390×844`, and `430×932` verifying:
    - Main screen fits in one viewport with zero horizontal and zero vertical scroll.
    - Compact header keeps the brand and language `<select>` usable, **Latest Number** banner is horizontal, **Draw Board** displays all 90 circular tokens in 10 columns × 9 rows, draw button sits below the board, intro copy and keyboard hints are hidden.
    - **Options Drawer** starts closed, opens via the **Options** trigger, displays progress, legend, **Recent Draws**, **Number Checker**, **Shake the bag**, and **Reset**.
    - Drawer closes via its `×` button, backdrop click, and `Escape`.
    - **Shake the bag** inside the drawer closes the drawer and shows the toast above.
    - **Reset** inside the drawer shows the confirmation dialog above the drawer; cancelling keeps the drawer open and preserves drawn numbers; confirming closes the drawer and clears the board.
    - **Number Checker** validates and highlights numbers live inside the drawer without altering the game.
    - Resizing from `390×844` (with the drawer open) to `768×1024` automatically closes/resets the drawer and restores normal **Tablet / Desktop Layout** visibility.
    - Language selector translates the **Options** label across `en`, `fr`, `de`, and `it`.
- **Secondary seam — Existing i18n unit test (`npm test`)**:
  - Prior art: existing dictionary parity test ensuring every supported locale (`en`, `fr`, `de`, `it`) contains the exact English key set with non-empty strings. Adding `options` is verified automatically with no new test seam needed.

## Out of Scope

- Smartphone landscape layouts wider than `767px` (e.g., `844×390`, `932×430`) — per ADR-0001.
- Changing the color palette to the amber/cream mockup theme.
- Replacing the native language `<select>` with flag buttons.
- Replacing the existing `Lotto` brand mark/title with `"Lotto — Draw Board"`.
- Using an 8-column or 9-column grid on smartphone.
- Changing any game rules, draw cooldown duration, Web Crypto RNG, toast duration, or 24-hour `localStorage` persistence.

## Further Notes

- Domain vocabulary is documented in `GLOSSARY.md` at the repository root.
- The breakpoint isolation rationale is recorded in `docs/adr/0001-smartphone-viewport-breakpoint.md`.
- Note on existing CSS structure: ensure the existing `@media (max-width: 1100px)` block does not accidentally interfere with the `@media (max-width: 767px)` **Smartphone Layout** rules (while keeping `768px–1100px` behavior completely unchanged).
