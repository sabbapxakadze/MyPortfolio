# ADR 0001: Calm landing redesign

Status: accepted, December 2026

## Context

The first redesign looked good but moved too much while scrolling: smooth momentum scrolling, fade-ins on every section, counting numbers and a glow that drifted forever. The owner likes the overall design and wants it calmer. The FlowDesc landing page (`apps/web/src/pages/landing`) was the reference. Only some of its ideas were wanted, not its look. One of its rules was adopted as a hard limit: nothing may move by itself for more than 5 seconds (WCAG 2.2.2, Level A), with no Pause button.

## Decisions

1. **Native scrolling.** Removed the Lenis library, the scroll fade-in wrapper and the counters. Nav links and "Back to top" use the browser's own scrolling. The JavaScript is about 15 KB smaller.
2. **Motion that ends within 5 seconds.**
   - The hero aurora fades in and drifts for 4 s, then rests.
   - The green "Available" dot pulses 3 times, then stays lit.
   - The FlowDesc screenshots do one lap (Board, Issues, Analytics, 2.5 s each) and stop. Pointer, focus or a click on them stops the lap for good. With reduced motion it never starts. If it was never touched, it starts again after the section is scrolled away.
3. **Real screenshots.** FlowDesc is shown with 2560x1600 WebP captures of the public demo, one set for light and one for dark, swapped with the theme. The old 1440x900 JPEGs were blurry on retina screens.
4. **"Under the hood" band.** Four measured numbers in bordered cells, a note on what they were measured on, the tools used and a link to the code. It replaces the four "How I build" cards, so the same numbers are no longer repeated. The band keeps the same dark look in both themes through its own tokens.
5. **Colour.** 60-30-10: neutral surfaces, one pink accent for actions. The hero aurora also uses violet and blue as decoration, which is more than 10% of the first screen on purpose. Every colour used in a component is a token (`--primary`, `--primary-ink`, `--band-*`, `--aurora-*`, `--status-available`). The only literal colours are the two `theme-color` meta tags in `index.html`, because a meta tag cannot read CSS variables.
6. **Contrast on real pixels.** Contrast is measured against what is really behind each text (text hidden, screenshot, compare), because the glow, the frosted top bar and the shadows change it. This found and fixed: the hero text over the aurora on phones and tablets (the lights now sit in the corner and at the bottom edge below 1280 px), the frosted top bar over the dark band in light mode (more opaque), small pink text on pink-tinted pills in light mode (new `--primary-ink`), and the caption under the screenshot (clear of its shadow).
7. **Fit.** The page must be no wider than the screen at 360, 390, 768 and 1440 px in both themes. This found a real bug: the dark-mode glow behind the screenshot made the page 16 px wider than a phone. It is now clipped at its section.

## Not adopted from the reference, and why

- The pinned story (sticky picture beside scrolling steps): it is the most scroll-driven part, and the owner dislikes scroll motion.
- Serif headings: they would change a look the owner likes.
- Floating UI cards in the hero: the first screen uses the aurora instead.
- A Playwright test suite: not asked for yet. The checks below were throwaway scripts (headless Edge over the DevTools protocol) and are not in the repository.

## Trade-offs

- The hover link between the old cards and the tools table is gone. The table is now plain.
- Stopping the lap when the pointer enters the screenshots follows the reference. A mouse already resting over the section while scrolling in may stop the lap early. This was not tested.
- The aurora no longer drifts forever, so the hero is calmer but also slightly less alive after 4 seconds.

## What was checked

Each check was seen failing first (on the old code, or on code broken on purpose), then passing, and every broken file was restored byte for byte.

- No animation outlasts 5 s (listing `document.getAnimations()` 6.5 s after load): from 4 infinite animations to none.
- The lap goes Board, Issues, Analytics and stops; hover stops it; reduced motion keeps it still.
- One `h1`, no skipped heading levels, the band is a labelled section with an `h2`, its lists have names.
- The band looks identical in light and dark.
- Page fits 360, 390, 768 and 1440 px, both themes.
- Real-pixel contrast of every text on the page, both themes, at 390, 768, 1024 and 1440 px. The checker was shown to report failures when text is made deliberately faint.

## Not checked

Safari, Firefox, a real phone, a screen reader reading the automatic tab change, a mouse resting over the section while scrolling, the page with a very large text size, and contrast of hover states.

## Facts the owner must keep true

- "Timings measured on a development database" comes from the FlowDesc landing page, not from the CV.
- The About text says "fourth year" and "more than two years". Update them each year.
