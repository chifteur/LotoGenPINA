# Isolate smartphone layout with `max-width: 767px`

The smartphone layout must adapt portrait phones to a single-screen presentation with an Options Drawer while leaving tablet and desktop rendering completely unchanged. We activate the smartphone layout strictly via `@media (max-width: 767px)` (and close/reset the drawer if the viewport widens past `767px`) rather than using `navigator.userAgent` sniffing or `@media (pointer: coarse)`.

## Considered Options

- **`@media (pointer: coarse)` / `(hover: none)`**: Rejected because it matches touch tablets (iPad, Android tablets) as well as phones, violating the hard requirement that tablet rendering remain unaffected.
- **`navigator.userAgent` / `userAgentData.mobile`**: Rejected because it is fragile, spoofable, ignores foldables and resized viewports, and requires JS before first paint (causing layout flash).
- **`@media (max-width: 767px)`**: Chosen because it aligns with the existing `min-width: 768px` boundary already encoded in `styles.css` and guarantees zero impact on tablets (`>= 768px`) and desktops.
