# UX audit of the computer layout, 2026-12-08

Requested because the app "feels odd" on a computer. Screens photographed at 1680 × 965, Spanish, dark theme, against the mocked API of the browser tests with extra decks, cards and results (a temporary spec; `ux-shots` still uses 1280 × 800). Pictures were flat placeholders, so nothing here judges card art. **Not audited:** the scanner past its loading error, light theme, art background, other widths, and real users.

Severity: **high** slows a main task or makes the app feel broken; **medium** causes friction; **low** polish.

## Root cause

The computer layout is the phone layout made wider: full-width boxes stacked in one column, with rarely used tools above the content.

| # | Severity | Area | Finding | Proposed change |
|---|---|---|---|---|
| 1 | High | Deck | The first card starts at y = 690 of 965: hero (208 px), commander bar, settings and import panels, add box, board tabs and view switch come first. About five cards are visible. | Two columns from the top: deck identity, tools and analysis on one side, cards on the other. |
| 2 | High | Collection | The first card starts at y = 654: import, export, stats, currency and the filter panel come first. | Title, summary and actions in one bar; filters in a side column. |
| 3 | High | Collection | Rows are 120 px tall with three text links (art, edit, remove), against "one line per card" in the design system. About two cards are visible. | Compact rows or the card grid by default; actions in the card sheet, as on the deck page. |
| 4 | High | All | Content width changes between pages (1024 px, 1280 px on a deck) and neither lines up with the header, which spans the window. Each side is empty for 328 px on most pages. | One content width (80 rem) for every page, header included. |
| 5 | Medium | Deck | The commander appears three times (bar, analysis, first row) and the color identity twice. | Show it once, in the deck identity panel; keep its row in the list. |
| 6 | Medium | Deck | While scrolling, the sticky commander bar floats over the rows, and the side panel scrolls on its own and is cut off at the bottom. | One sticky side column; no separate commander bar on a computer. |
| 7 | Medium | Deck | In an 846 px row the name is at one end and the quantity buttons about 600 px away. | Cards in two columns, grouped by type. |
| 8 | Medium | Decks | Three ways to create a deck are stacked above the decks, one of them outlined as if selected. *Delete* is always visible on every tile. | One "New deck" button that offers the three; delete behind a menu on the tile. |
| 9 | Medium | Search | Type is asked twice (a text box and chips) and the filters push results to y = 376. | Filters on one line, with the type box inside "more filters". |
| 10 | Low | Scan | The load error still shows internal English text ("Not an art index file"). Same as finding 8 of the 2026-12-07 audit. | Translated message with what to do. |

## What works

The card detail dialog (picture beside editions and the add form), the deck card sheet, the gallery view and the appearance page.

## Suggested order

1. Common frame (4): small, and every page benefits.
2. Deck page (1, 5, 6, 7): needs a mockup first.
3. Collection (2, 3): needs a mockup first.
4. Decks list and search (8, 9), then the scan message (10).

## Progress

- 2026-12-08: findings **1, 5, 6 and 7** addressed on the deck page. Three mockups were drawn (side panel, name columns, picture stacks) and all three were built behind a view switch, next to the gallery. The top bar now lines up with the widest pages (part of finding 4; the other pages keep their 64 rem). Checked in headless Chromium with placeholder pictures; not yet with real card art or in Firefox.
