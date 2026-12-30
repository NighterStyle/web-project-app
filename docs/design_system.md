# Design System: Reelwatch (Deadlock-Inspired Noir)

> **Source of truth** for all UI, styling, typography, and component decisions in Reelwatch. Re-read this file before building or modifying any visual component.

## Palette & Tokens

- **Background Base:** `#0D1617` (deep charcoal-teal)
- **Surface / Card:** `#142123` (elevated slate-green)
- **Surface Border:** `#223638` (crisp 1px border)
- **Primary Accent (Spectral Emerald):** `#2EE59D` (active nav underline, Hero CTA, hover borders, progress bar fill)
- **Accent Muted:** `#1E8A63` (translucent fills, subtle glows)
- **Text Primary:** `#E6EFEF` (warm off-white)
- **Text Secondary:** `#8FA5A6` (muted teal-grey metadata)
- **Rating Star:** `#F5B942` (warm noir gold; optional emerald-400 variant for interactive star picker)

## Typography (via `next/font/google`)

- **Display (`--font-display`):** `Cinzel` (500, 600, 700) — wordmark (`REELWATCH`), Hero title (`THE THIRD ECLIPSE`), section headers (`CURRENTLY TRACKING`, `RECOMMENDED REELS`).
- **UI / Sans (`--font-sans`):** `Inter` (400, 500, 600) — nav links, badges, metadata, buttons, search input.

## Glow & Border Rules

- Borders: `1px solid #223638`, `rounded-lg` (`8px`) or `rounded-xl` (`12px`).
- Hover / Active glow: `shadow-[0_0_20px_-5px_rgba(46,229,157,0.45)]` + border transition to `#2EE59D`.
- Never use chunky outlines or heavy neon gradients. Keep the surface dark, flat, and atmospheric.
- Icons: Use `@heroicons/react` (already installed) — do **NOT** install `lucide-react`.

## Layout Blueprint (Dashboard Mockup)

1. **Top Navbar (`h-16`, sticky, translucent `#0D1617/90` with `backdrop-blur-md` and `1px solid #223638` bottom border):**
   - Left: Film reel icon + `REELWATCH` wordmark (`Cinzel`, uppercase, tracked).
   - Center: Uppercase nav links (`DASHBOARD`, `WATCHLIST`, `LIBRARY`, `DISCOVER`) with `#2EE59D` bottom underline on the active link.
   - Right: Pill search input (`#142123`, border `#223638`) routing to `/search?q=...` (keeps nav tabs unhighlighted on `/search`) + circular user avatar with subtle `#2EE59D` glow ring and dynamic `LVL X` pill badge computed from watched movies (or `SIGN IN` link when logged out).
2. **Hero Banner:**
   - Rounded-xl (`12px`) framed card with `1px solid #223638`, dark charcoal-teal scrim on the left fading smoothly over atmospheric noir artwork on the right.
   - Stacked `Cinzel` title (`THE THIRD` / `ECLIPSE`).
   - Rating chip (`★ 9.4 / 10`) + dot-separated genre metadata (`NOIR • OCCULT • SCI-FI`).
   - Translucent emerald CTA button (`TRACK FILM`).
3. **Horizontal Poster Carousels & Grids:**
   - Section header in `Cinzel` uppercase + thin `#223638` horizontal divider line + prev/next square arrow buttons.
   - Desktop poster grids standardized to `lg:grid-cols-6` (matching `Picked For Your Taste`, `/discover`, `/search`, and `/watchlist`).
   - Portrait `aspect-[2/3]` movie cards with subtle inset hairline framing (`ring-1 ring-inset ring-[#E6EFEF]/10`), dark bottom scrim, resting semantic status badge (`WATCHED` emerald `#2EE59D`, `WATCHING` gold `#F5B942`), and thin `#2EE59D` progress bar **only** for partial progress (`0 < % < 100`).
   - Never use off-palette hues (e.g. purple) for card tracking states. Match `WATCHING` card border, badge, and active button to `#F5B942`; keep `WATCHED` in `#2EE59D`.
   - On touch devices (`@media (hover: none)`), keep quick actions and compact title/rating captions visible, and move status badges to top-left to avoid overlapping bottom controls.
   - First/active carousel card displays crisp `#2EE59D` border + spectral emerald glow; avoid per-card JS `filter: blur()` on carousel edges (use narrow, soft edge veils and clip-only opacity/scale attenuation).
