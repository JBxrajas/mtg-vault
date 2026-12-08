# Design system

What the web app (`apps/web`) looks like today and the rules for changing it. The values live in `apps/web/src/styles.css`; if this page and the stylesheet disagree, the stylesheet is right and this page needs fixing. The landing page has its own styles in `src/landing.css`.

## Principles

1. **Phone first.** The collection is managed with cards in one hand. Design at 390 px, then widen.
2. **Cards are the content.** Card pictures and names come before controls. Anything used rarely (import, export, settings, help) must not push the cards below the first screen.
3. **One primary action per screen**, in `--primary`.
4. **Same words in English and Spanish.** Spanish is longer: leave room, never fix a width to an English label.
5. **Readable over any background**, including a user's card art.

## Color tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f5f4fb` | `#0f0e1a` | Page (can be tinted by the user) |
| `--surface` | `#ffffff` | `#1a1930` | Panels, controls |
| `--surface-2` | `#eeedf8` | `#24223f` | Selected or nested areas |
| `--border` | `#dcdaee` | `#35325a` | Outlines |
| `--text` | `#1c1b2e` | `#ecebfa` | Text |
| `--muted` | `#62607c` | `#a09db8` | Secondary text |
| `--primary` | `#5b4bdb` | `#8b7dff` | Main action, links, focus ring |
| `--on-primary` | `#ffffff` | `#11101f` | Text on primary |
| `--accent` | `#f0a500` | `#ffc233` | Highlights |
| `--danger` | `#c62828` | `#ff6b6b` | Errors, destructive actions |
| `--ok` | `#1b7a3a` | `#5fd68a` | Success |

Never write a hex color in a component; add a token if one is missing. Mana colors are the `.pip-*` classes. Color is never the only sign of a state.

Themes: system by default, or forced with `data-theme`. `data-bg` tints the page. `data-art` puts blurred card art behind a frosted `.page` sheet.

## Shape, type, space

- Radius `--radius` (14 px) for panels, `--radius-sm` (10 px) for controls, full round for chips.
- Shadow `--shadow`, only on raised things.
- System font stack, line height 1.45, `h1` 1.6 rem.
- Spacing in rem; page padding 1.25 rem / 1 rem.

## Controls

- **Touch targets are at least 44 × 44 px** (`2.75rem`, already the default for `button`, `input`, `select`). Chips, icon buttons and link buttons are below that today (see the audit); new ones must not be.
- `button[type=submit]` and `.btn-primary` for the main action; `button.link` for secondary text actions, not for destructive ones.
- Destructive actions ask for confirmation or can be undone.
- Toggles use `aria-pressed`; every icon-only button has a label.
- Focus is the 3 px `--primary` outline; do not remove it.

## Lists and sheets

- A long list of cards is **one line per card** (picture, name, a few facts) or a **gallery**, never a block of controls per card.
- Everything that acts on one item goes in its **sheet** (`DeckSheet`): from the bottom on a phone, centered on a computer, closed by Escape, the × or a tap outside. The destructive action is last and apart, and can be undone.
- Rarely used tools go behind one **⋯** button so the content starts on the first screen.
- On a computer, lines that are only pressed with a pointer may be lower than 44 px (down to 26 px in the deck's *Columns* view); the phone layout may not.

## Layout

- Bottom navigation below 720 px, top navigation from 720 px.
- `.page` is 64 rem wide, `.page.wide` 80 rem.
- Nothing is wider than the window at 360 px (`e2e/overflow.spec.ts`).

## Words

Plain, short, in the user's terms. An error says what happened and what to do, in the interface language; never show a raw internal message.

## Cards with art behind them

Deck tiles and the deck header on a computer lay a shade over the commander's art. Set `background-origin: border-box` on them:
with a transparent border, the default leaves the bare art showing along the edges. An action on top of such a card
(Delete) gets its own row inside the card's padding and never covers the progress bar.
