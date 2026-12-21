# 01: Baseline non-regression (768×1024) and single-screen Smartphone Layout

**What to build:** Establish a portrait tablet non-regression check (`768×1024`) and deliver the single-screen **Smartphone Layout** under `@media (max-width: 767px)` (per ADR-0001). On portrait smartphones (`360×740`, `375×667`, `390×844`, `430×932`), the main screen fits inside one viewport with zero horizontal or vertical scrolling, showing only the compact header (`Lotto` brand mark/title + compact language `<select>` without visible label text), the horizontal **Latest Number** banner (label left, large rounded square badge right), the **Draw Board** title and 90 circular tokens in 10 columns × 9 rows using the existing palette and accessible state markers, and the full-width primary draw button with cooldown bar below the board. Intro copy and keyboard `Space` hints are hidden on smartphone. Secondary controls remain temporarily hidden under `<= 767px` until Ticket 02 exposes them in the **Options Drawer**, while remaining completely untouched at `>= 768px`.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] Existing desktop and tablet Playwright tests (`1024×768` through `1920×1301`) continue to pass without weakening assertions.
- [x] A new `768×1024` portrait tablet Playwright test passes with zero horizontal overflow and no **Options Drawer** trigger visible.
- [x] All smartphone CSS rules — including lifting the `768px` minimum body width — are strictly scoped inside `@media (max-width: 767px)`, leaving `>= 768px` rendering unchanged.
- [x] On `360×740`, `375×667`, `390×844`, and `430×932`, the main screen fits within one viewport with zero horizontal and zero vertical scroll.
- [x] The header preserves the existing `Lotto` brand mark/title and native `<select>` language switcher (with its accessible label intact and visible label text hidden on smartphone).
- [x] The **Latest Number** banner renders horizontally with the label on the left and the number inside a prominent rounded square badge on the right, preserving the draw animation.
- [x] The **Draw Board** shows its title only (without its description) and renders all 90 numbers as circular tokens in 10 columns × 9 rows, preserving the existing color palette (`#466ff0` drawn, `#cfe874` latest draw, white undrawn) and accessible contrast/state cues beyond color alone.
- [x] The primary draw button sits full-width below the **Draw Board** and retains the one-second cooldown lock and progress indicator.
- [x] Introductory text (`eyebrow`, main `h1`, intro copy) and keyboard `Space` hints are hidden in the **Smartphone Layout**.

## Resolution

Implemented in `60a5739` and refined in `bf492c4` on `feat/smartphone-layout`.
