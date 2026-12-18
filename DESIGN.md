# DESIGN.md — Peekaboo Web Design System (Uber-derived, monochrome structure)

> **This is a prompt document.** It is written to be handed to an implementing agent as the
> single source of truth for the visual redesign of the Peekaboo web client. Every rule here is
> normative: **MUST** = non-negotiable, **SHOULD** = default unless there is a stated reason.
> When this document conflicts with existing code, **this document wins** — change the code.

**Scope:** the whole `client/` web app — public marketing pages, auth screens, and the
authenticated dashboard (tables, modals, charts, sidebars).
**Out of scope:** `server/`. Do not touch it. (The Flutter rider app in
`mobile/` follows these tokens; where this prose and the implemented
client UI disagree, the client code wins — see
`docs/mobile-flutter-rebuild.md`.)

**Reference:** interaction and layout behaviour is modelled on `uber.com` (values below were
measured from the live site, not guessed). Peekaboo is **not** a clone — its own structural palette
is monochrome and its typography is a different face at lighter weights. The narrow identity, map,
and consequence exceptions below do not become general-purpose accent colors.

---

## 0. Before anything else: Tailwind v4 syntax

This project is on **Tailwind CSS v4**. The v3 shorthand for CSS variables was **removed**.

- Correct: `bg-(--ink)`, `text-(--muted)`, `rounded-(--radius-control)`, `border-(--line)`
- Broken, silently: `bg-[--ink]`, `text-[--muted]`, `rounded-[--radius-control]`

The bracket form does not error. It compiles to nothing, the class is dropped, and the element
renders with no color, no border, and no radius. A first pass at this redesign wrote 2,002 of
them across 152 files and the entire app rendered as unstyled text. `[var(--x)]` inside a
composite value (`shadow-[var(--ink)_0_0_0_1px_inset]`) is still correct — the rule is about the
bare-variable shorthand only.

Verify with: `grep -rE '\-\[--[a-z-]+\]' --include='*.tsx' src` — must return nothing.

## 1. The seven hard constraints

Every change MUST satisfy all seven. If a proposed change breaks one, the change is wrong.

1. **Black structure, colour by area.** Layout, navigation, selection, focus, text, tables and
   forms use white, black, and the neutral ramp between them. Colour comes from four area hues
   (§1.2), each naming one part of the business everywhere it appears. A hue MUST NOT be used
   for an area it doesn't name, and MUST NOT be the only carrier of meaning.
2. **Highlight = inversion ("vice versa").** The only way to mark something as selected, active,
   current, or checked is to swap ink and paper: the element takes the foreground color as its
   background and the background color as its text. Never a tint, never an accent bar in color.
3. **DM Sans, and only DM Sans.** One family for 100% of the UI. No monospace, no display face,
   no icon-font text, no `ui-monospace` fallback, no second "utility" family.
4. **Light weights.** `400` is the default for everything, including field labels, nav items,
   table headers, badges, tabs and every button. `500` is reserved for page, section and card
   titles, the primary (`default`) button, and the inverted selected item. `600`+ is forbidden. `300` is permitted only at display sizes ≥ 48px.
5. **No gradients. Zero exceptions.** No `linear-gradient`, `radial-gradient`, `conic-gradient`,
   or gradient scrims on images. Flat fills only. The animated link underline uses a
   pseudo-element, not a gradient (§7.4). Do not smuggle one past the check with a CSS escape
   such as `linear-\000067radient` — that is the same violation, written to defeat the grep.
6. **Uber interaction physics.** Buttons, nav items, menus, and links use the exact easing,
   duration, and press/hover mechanics specified in §6. Notably: **press is a full-surface inset
   overlay, never a transform.**
7. **Borders over shadows.** Structure comes from 1px lines and flat surface steps. Only menus,
   popovers, and modals may cast a shadow (§6.4).

**And one rule about how much black.** Monochrome does not mean black-dominant. The ground is
paper; black is the accent that marks the primary action, the selected thing, and the frame of
the app. Reserve full-bleed `--ink` surfaces for the navigation bar, the footer, and **at most
one** closing call-to-action per page. Page heroes, sidebars, cards, and section bands stay on
paper with a `--line` hairline. Two black slabs stacked — a black bar above a black hero, or a
black nav beside a black sidebar — is the failure mode this rule exists to prevent.

### 1.1 Deliberate colour exceptions

- **Third-party brand marks preserve their official colours.** A partner or platform mark is
  someone else’s identity; recolouring it makes the mark less accurate. The colour stays confined
  to the mark and never decorates nearby UI.
- **Geographic basemaps retain the provider’s full default colours.** A basemap is a readable
  depiction of the world, closer to a photograph than a branded surface. Peekaboo-owned overlays,
  pins, controls, and legends remain in the monochrome system and distinguish meaning by shape,
  glyph, and copy rather than colour alone.
- **Consequence states may use the `--danger` and `--approve` families.** Red makes failure or a
  destructive commitment immediately legible; green marks a resolved or approved outcome. Copy,
  icons, and shape remain mandatory, so colour is never the only carrier of meaning.
- **Two more meanings exist inside the authenticated app: `--warning` and `--info`.** `warning`
  is a state that needs attention but has not failed — a pending payment, an order past its
  window. `info` is a neutral fact the reader did not ask for — a trend direction, a comparison.
  The same rule applies: icon and label first, colour second.
- **Chart series carry real hue.** This is the one place colour is not reinforcement but the
  label itself: four grey strokes on one axis are not tellable apart, and no icon can be attached
  to a line. `--chart-1..5` are therefore genuine hues. Multi-series charts MUST still vary
  `strokeDasharray` (see `CHART_DASH`) so the reading survives greyscale and colour-blindness.

**Scope.** Primary actions stay `--ink` everywhere; colour never marks "this is the main
button", only "this is what will happen" or "this belongs to that area" (§1.2).

### 1.2 Area hues

| Area | Hue | Tint | Strong (lines, icons on paper) | Text on the hue |
| --- | --- | --- | --- | --- |
| `send`: sending, pickup, the brand | `--hue-send` `#ffc83d` | `#ffedb3` | `#a67c00` | black |
| `ride`: riders, live tracking | `--hue-ride` `#2ed3be` | `#cdf3ec` | `#0e9c89` | black |
| `business`: businesses, plans | `--hue-business` `#7a4df5` | `#e8dfff` | `#7a4df5` | white or black |
| `money`: payments, billing | `--hue-money` `#7c94f4` | `#dfe5fd` | `#5470e8` | black |

- **Fills, dots, tiles and lines, never body text on paper.** Yellow and teal are under 3:1 on
  white. A line or icon drawn on paper uses `-strong`. Text on a hue or tint is black; secondary
  text on a tint uses `--muted-on-tint` (`#545454`, ≥ 5.9:1 on every tint).
- **Selection is still inversion (constraint 2).** A selected nav item, tab or chip is black with white
  text, never a hue. Primary buttons stay `--ink`.
- **Black dominates.** Nav, footer, buttons, selection and text stay black. Hue marks belong to
  content, not chrome.
- **Bands:** at most two tinted section bands per page (`band-send`, `band-ride`,
  `band-business`, `band-money` utilities).
- **One bold moment per page.** On the landing page it is the drawn marker on the hero
  headline.
- **Signed-in app: accents only.** Sidebar section icons sit on their area tint, stat labels get
  an area dot, charts take the area's colour. Tables, forms, modals and focus stay monochrome.
- **Dark mode:** hues keep their hex (each reads on black); tints become
  `color-mix(in oklab, <hue> 18–22%, black)` and `-strong` lifts to the hue.
- **Components never hard-code a hue:** use `AreaTone` and its maps in `client/src/lib/areaTone.ts`.
- **Mobile** uses the same four hues (`PkHues` in `mobile/lib/src/theme/tokens.dart`).

### 1.3 Brand accent (the send hue)

The brand primary is the send hue: `--brand-accent` is `var(--hue-send)`. It marks emphasis,
never state or action:

- **Allowed:** one `mark-accent` phrase per headline (flat `--brand-accent-soft` wash, never a
  gradient), the accent underline on select marketing links, and the `testimonial-dot` bar that
  accompanies (never replaces) the inversion-selected pager dot. Copy chooses the marked words
  per locale with `*…*` via `AccentMarked`.
- **Forbidden:** button fills or text, status/state carriers of any kind, focus rings, selection
  fills, brand-mark recolouring, full-bleed accent grounds, and white text on the solid accent
  (contrast fails — `--brand-accent-ink` black is the only text ink on accent fills).
- The hero marker is drawn, not a flat wash: an uneven SVG stroke that draws on once (§8).
  `forced-colors: active` drops it and falls back to `CanvasText`.

---

## 2. Color tokens

Tokens are **semantic**, not literal, so that dark mode is a true mirror rather than a second
palette. Never write a raw hex in a component — always a token.

Replace the entire `:root` / `.dark` block in `client/src/index.css` with this.

```css
:root {
  /* Ground and ink — these two invert in dark mode, everything follows */
  --paper:          #ffffff;  /* page background */
  --ink:            #000000;  /* primary text, primary button fill, selected fill */

  /* Neutral ramp (light) */
  --surface:        #f3f3f3;  /* inputs, quiet cards, ghost-button hover */
  --surface-hover:  #e2e2e2;  /* hover on --surface, secondary-button hover */
  --surface-sunken: #fafafa;  /* zebra rows, subtle section banding */
  --line:           #e2e2e2;  /* default 1px border */
  --line-strong:    #afafaf;  /* emphasized border, input focus outline */
  --muted:          #6e6e6e;  /* secondary text — 5.1:1 on paper, AA at any size */
  --muted-weak:     #757575;  /* non-text and ≥18.66px only — 4.5:1 borderline */
  --disabled-fg:    #afafaf;

  /* Press overlays — chosen by the SURFACE the control sits on, not by theme */
  --press-on-ink:   rgba(255, 255, 255, 0.20);
  --press-on-paper: rgba(0, 0, 0, 0.08);

  --overlay:        rgba(0, 0, 0, 0.60);  /* modal scrim */
  --shadow-menu:    0 4px 16px rgba(0, 0, 0, 0.16);
  --shadow-modal:   0 8px 40px rgba(0, 0, 0, 0.24);
}

.dark {
  --paper:          #000000;
  --ink:            #ffffff;

  --surface:        #141414;
  --surface-hover:  #232323;
  --surface-sunken: #0a0a0a;
  --line:           #2e2e2e;
  --line-strong:    #5e5e5e;
  --muted:          #a3a3a3;   /* 8.3:1 on black */
  --muted-weak:     #8f8f8f;
  --disabled-fg:    #5e5e5e;

  /* Overlays do NOT flip with theme — a black button in dark mode is a WHITE button,
     so it still needs the dark press overlay. Surface decides, not mode. */
  --press-on-ink:   rgba(255, 255, 255, 0.20);
  --press-on-paper: rgba(0, 0, 0, 0.08);

  --overlay:        rgba(0, 0, 0, 0.72);
  --shadow-menu:    0 4px 16px rgba(0, 0, 0, 0.55);
  --shadow-modal:   0 8px 40px rgba(0, 0, 0, 0.70);
}
```

**Mapping to the existing shadcn layer.** Keep the `--background`/`--foreground`/`--primary`
names that `components/ui/*` already consumes, but redefine them as aliases so there is one
source of truth:

```css
:root, .dark {
  --background: var(--paper);
  --foreground: var(--ink);
  --card: var(--paper);
  --card-foreground: var(--ink);
  --popover: var(--paper);
  --popover-foreground: var(--ink);
  --primary: var(--ink);
  --primary-foreground: var(--paper);
  --secondary: var(--surface);
  --secondary-foreground: var(--ink);
  --muted-foreground: var(--muted);
  --accent: var(--surface);
  --accent-foreground: var(--ink);
  --destructive: var(--ink);       /* destructive is communicated by copy + icon, not hue */
  --border: var(--line);
  --input: var(--line);
  --ring: var(--ink);
}
```

**Delete outright:** the `--color-secondary-*` yellow ramp in `@theme`, `--peekaboo-yellow`,
`--peekaboo-yellow-dark`, `--ops-signal`, `--ops-route`, `--ops-alert`, and the whole `--ops-*`
group if unreferenced after migration.

### 2.1 The inversion rule

This is the load-bearing idea of the system. Selection is a **swap**, not a tint.

```css
::selection { background: var(--ink); color: var(--paper); }

/* Scoped on purpose. A blanket [data-state] rule repaints every Radix node that
   happens to be open, which turns menus and switches into black rectangles. */
[role="tab"][aria-selected="true"],
[role="option"][aria-selected="true"],
[role="tab"][data-state="active"],
a[aria-current="page"],
button[aria-current="page"],
[data-selected="true"] {
  background-color: var(--ink);
  color: var(--paper);
}
```

Applies to: segmented tabs, active nav item, current pagination page, checked checkbox/radio,
selected table row, chosen filter chip, active sidebar item, the "on" side of a switch, and the
selected day in the calendar. In light mode a selected thing is **black on white**; in dark mode
the same component is **white on black**. Nothing else marks selection.

Inverted regions (a black header on a white page) are legitimate and encouraged — inside them,
`--paper` and `--ink` are locally swapped via a `.invert-surface` utility so that children keep
working without special-casing:

```css
.invert-surface {
  --paper: #000000; --ink: #ffffff;
  --surface: #1a1a1a; --surface-hover: #2b2b2b;
  --line: #2e2e2e; --muted: #a3a3a3;
  background-color: var(--paper); color: var(--ink);
}
.dark .invert-surface {
  --paper: #ffffff; --ink: #000000;
  --surface: #f3f3f3; --surface-hover: #e2e2e2;
  --line: #e2e2e2; --muted: #6e6e6e;
}
```

### 2.2 Status

A status reads at a glance in a long list, so it gets a solid label in one of five standard tones
(green, slate, amber, red, grey). Statuses deliberately don't use the area hues: they mean
outcome, not area.
The label text always carries the meaning, so colour is never the only signal. There is no icon.

| Tone | Statuses | Token | Fill |
| --- | --- | --- | --- |
| Done | COMPLETED, DELIVERED, ACCEPTED, PAID, BILLING_PAID, SUCCESSFUL, PAYMENT_DEFERRED | `--status-done` | `#2f7d3a` green, white text |
| In progress | IN_TRANSIT, IN_PROGRESS, ASSIGNED, ACTIVE | `--status-progress` | `#475569` slate, white text |
| Waiting on someone | PENDING, CONFIRMED, WAITING, PROCESSING, REQUESTED | `--status-waiting` | `#b45309` amber, white text |
| Stopped | CANCELLED, REJECTED, FAILED, SUSPENDED | `--status-failed` | `#b91c1c` red, white text |
| Nothing yet | DRAFT, CREATED, INACTIVE, ARCHIVED, anything else | `--status-neutral` | `#6b7280` grey, white text |

- **Shape:** 22px tall, `px-2`, 12px/400 text, `--radius-badge` (4px) corners. Not a pill.
- **Same fills in dark mode.** Each text/fill pair is at least 4.5:1 (`--status-*-on`).
- Payment status codes (`01`, `02`, `03`) resolve through `normalizeStatus` before lookup.
- **One component:** `components/inputs/StatusBadge` (tone from `statusTone.ts`). Pass `tone` and
  `label` for a state that isn't a status code, such as a batch row's "Valid" or "3 issues".
  `UserStatusBadge` wraps it.
- Labels that are not states (roles, file names, counts) keep the neutral `ui/badge` variants.

**Charts (`recharts`).** Series colours come from `--chart-1..5`: the area hues at their
`-strong` shade, so each is ≥ 3:1 on white. A single-series area chart uses a black line over a
flat fill in the area's tint — no gradient. Multi-series charts MUST
additionally differentiate by `strokeDasharray` (`CHART_DASH`) because hue alone fails for
colour-blind readers and low-contrast displays. Grid lines use `--line`; axis text uses `--muted`
at 12px/400.

One component covers every chart in the app, and a new chart SHOULD use it rather than
a bespoke file:

| Component | Use |
| --- | --- |
| `components/charts/SeriesChart` | Any cartesian chart. `kind` is `line`, `bar`, or `area` — these differ by one mark, so they are a prop, not three files. |

Every chart takes a required `ariaLabel`: marks carry no text, so without it the chart is invisible
to a screen reader.

---

## 3. Typography

### 3.1 The single import

Replace the three-family import at the top of `client/src/index.css` with exactly this:

```css
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap');
```

```css
:root { --font-sans: 'DM Sans', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif; }
html { font-family: var(--font-sans); font-size: 16px; }
```

**Delete:** the `Google Sans`, `IBM Plex Mono`, and `Space Grotesk` imports; all three duplicate
`@utility font-ui` blocks (one of them declares a monospace stack — that is the exact thing this
system forbids); the `font-family` declaration inside the `*` selector; and the `font-size: 14px`
on `*` and `body` — the app moves to a 16px root with rem-based sizing.

Numerals: DM Sans has proportional figures by default. For table cells, money, phone numbers, and
counters, use `font-variant-numeric: tabular-nums` — **not** a monospace font. Ship it as a
`.tabular` utility.

### 3.2 Scale

DM Sans is geometric and sets tight; large sizes need negative tracking, small sizes need none.

**No letter-spacing anywhere.** DM Sans is drawn to sit correctly at every size; tracked-out
uppercase micro-labels are the single strongest "generated template" tell, and negative tracking
on headlines is the other half of the same habit. There is no `tracking-*` utility in this
codebase and no `letter-spacing` declaration in `index.css`. Section labels are sentence case at
normal spacing, or they are deleted.

| Role | Utility | Size | Line height | Weight |
| --- | --- | --- | --- | --- |
| Display (marketing h1) | `type-display` | `clamp(1.75rem, 1.4rem + 1.6vw, 2.375rem)` — 28→38px | 1.1 | 500 |
| h2 (section) | `type-h2` | `clamp(1.25rem, 1.1rem + 0.6vw, 1.5rem)` — 20→24px | 1.2 | 500 |
| h3 | `type-h3` | 1.0625rem / 17px | 1.35 | 500 |
| Dashboard page title | `type-page-title` | 1.125rem / 18px | 1.3 | 500 |
| Card / section title | `type-card-title` | 0.875rem / 14px | 1.4 | 500 |
| Metric / counter | `type-metric` | 1.375rem / 22px, tabular | 1.15 | 400 |
| Body | `type-body` | 0.875rem / 14px | 1.55 | 400 |
| Body small (UI default) | `type-body-sm` | 0.8125rem / 13px | 1.5 | 400 |
| Label / nav / button | `type-label` | 0.8125rem / 13px | 1.25 | 400 |
| Caption / meta | `type-meta` | 0.75rem / 12px | 1.45 | 400, `--muted` |
| Section eyebrow (rare) | `type-eyebrow` | 0.75rem / 12px | 1.4 | 400, `--muted`, sentence case |

Tailwind's own steps sit one notch lower too (`@theme` in `index.css`): `text-xs` 12px,
`text-sm` 13px, `text-base` 14px, `text-lg` 16px. The body is 14px; controls, tables and
menus are 13px.

**Compose the utility, never the size.** These are real `@utility` blocks in
`index.css`. A component writes `type-card-title`, not `text-lg font-normal`, so a
scale change is one edit rather than three hundred. Ad-hoc `text-[24px]`,
`text-2xl`, and `text-[11px]` are the thing this table exists to prevent.

**12px is the floor.** Nothing in the UI renders below `text-xs`. A 9, 10, or
11px label is not a smaller label, it is an unreadable one.

**Only titles and the selected nav item are 500.** Buttons, primary included, are 400. Labels, nav items, table headers,
badges, tabs and secondary buttons are 400: they are told apart from body copy by
size (13px against 14px), color (`--muted`) and position, not by weight. A UI where
every label is medium reads as bold everywhere and loses the one contrast step
that titles need.

Rules:
- Hierarchy comes from **size, spacing, and color** — never from weight jumps. A 500 heading over
  400 body is the entire contrast budget.
- Body copy MUST NOT exceed **68ch**; hero subheads MUST NOT exceed **46ch**.
- Never set `font-weight` on an element that already inherits 500 to "make it pop".
- Uppercase is reserved for genuine short codes (language codes such as EN / FR / RW). No all-caps
  buttons, labels, eyebrows, or headings.
- No `text-shadow`, no letter-spacing on body copy, no justified text.

---

## 4. Space, radius, layout

**Spacing scale (4px base):** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128. Nothing else.

**Radius:**

```css
--radius-control: 8px;   /* buttons, inputs, selects, menus, popovers, tables, stat strips */
--radius-card:    8px;   /* cards, image slots, modal panels; 8px is the ceiling for any frame */
--radius-pill:    999px; /* chips, segmented tabs, avatars */
--radius-badge:   4px;   /* status labels, loading bars */

/* Control heights — one scale for every input, select, and button, so a
   field and the button beside it always share an edge. */
--control-sm:  32px;  /* menu rows, table filters, compact toolbars, chips */
--control-md:  36px;  /* DEFAULT — every input, select, date picker, button */
--control-lg:  40px;  /* hero and auth primary CTA only */
```

Do not introduce a fourth radius or a fourth height. Tailwind maps `rounded-sm`
and `rounded-md` to `--radius-control`; `rounded-lg` and `rounded-xl` to
`--radius-card`.

**Container:** `max-width: 1280px`, `margin-inline: auto`, horizontal padding `20px` mobile /
`32px` sm / `40px` lg. This matches the measured Uber content width.

**Section rhythm:** vertical padding `40px` mobile, `48px` md, `56px` lg. Remember that adjacent
sections each contribute their own padding, so `56px` is a `112px` gap — at this type scale
anything larger stops reading as rhythm and starts reading as an unfinished page. Adjacent
sections are separated by whitespace or a single `--line` hairline — never by a colored band.

**Header:** `64px` tall, `position: sticky`, `top: 0`, `z-index: 50`, background `--ink` with
`.invert-surface` applied (black bar on the white site; white bar in dark mode). No border, no
shadow, no blur, no scroll-triggered resize.

**Grid:** 12 columns desktop, 4 mobile, gutter 24px. Card grids: 3-up desktop / 2-up tablet /
1-up mobile with a 24px gap.

---

## 5. Motion tokens

Measured from Uber; use these four and nothing else.

```css
--ease-flat:  cubic-bezier(0, 0, 1, 1);        /* linear — background/color changes */
--ease-menu:  cubic-bezier(0.2, 0.8, 0.4, 1);  /* menu and popover entrance */
--ease-glide: cubic-bezier(0.22, 1, 0.36, 1);  /* underline sweeps, icon nudges */

--dur-menu:  100ms;  /* menu open/close */
--dur-state: 200ms;  /* hover, color, background */
--dur-sweep: 500ms;  /* link underline */
```

- Transition **only** `background-color`, `color`, `border-color`, `box-shadow`, `opacity`, and
  `transform` on icons. Never `all`. (`transition-all` in the current `button.tsx` must go.)
- Page/section entrance animation is a single `opacity 0→1` plus `translateY(8px→0)` over 200ms.
  No stagger cascades, no spring physics, no parallax, no scroll-jacking.
- `@media (prefers-reduced-motion: reduce)`: all durations → 1ms, transforms → none. The existing
  block in `index.css` is correct — keep it and extend it to the new utilities.

---

## 6. Components

### 6.1 Buttons

Rewrite `client/src/components/ui/button.tsx`. Base (all variants):

```
inline-flex items-center justify-center gap-2 whitespace-nowrap
rounded-[--radius-control] text-sm font-normal cursor-pointer
transition-[background-color,color,border-color,box-shadow]
duration-200 ease-[cubic-bezier(0,0,1,1)]
disabled:pointer-events-none disabled:opacity-40
outline-none
```

| Variant | Rest | Hover | Active (press) |
| --- | --- | --- | --- |
| `default` (primary) | `bg-(--ink) text-(--paper)` | `bg-[color-mix(in_oklab,var(--ink)_88%,var(--paper))]` | inset overlay `--press-on-ink` |
| `secondary` | `bg-(--button-quiet) text-(--ink)` (#e6e6e6), no border | `bg-(--button-quiet-hover)` (#d6d6d6) | inset overlay `--press-on-paper` |
| `outline` | same as `secondary`: `bg-(--button-quiet)`, no border | `bg-(--button-quiet-hover)` | inset overlay `--press-on-paper` |

`--surface` (#f3f3f3) is too close to white to mark a button, so quiet buttons use their own one-step-darker fill.
| `field` | `border border-(--line) bg-(--paper)`, `justify-start`, weight 400 | `border-(--line-strong)` | focus: `border-(--ink)` + 1px inset ring |
| `ghost` | `bg-transparent text-(--ink)` | `bg-(--surface)` | inset overlay `--press-on-paper` |
| `link` | `text-(--ink) p-0 h-auto` + animated underline (§7.4) | underline sweeps to 100% | `color: var(--muted)` |

**A primary button is solid ink and a quiet button is grey, through every
state.** A quiet button never flips to a solid ink fill on hover: that is a
primary button in disguise, and it takes any child icon with a fixed colour
down to invisible. If a control needs to be solid, it was always `default`.

**`field` is the trigger shape.** Anything that opens a panel and sits in a form
row — date picker, combobox, file picker — uses `field`, not `outline`, so it
lines up with the inputs beside it and reads as a field rather than a button.

**Buttons cast no shadow, ever** (constraint 7). No `hover:shadow-*` on any
variant; only menus, popovers, and modals get one.

**The press effect — this is the signature move. Copy it exactly:**

```css
.btn:active            { box-shadow: var(--press-on-ink)   999px 999px 0 inset; }
.btn-on-paper:active   { box-shadow: var(--press-on-paper) 999px 999px 0 inset; }
```

A 999px inset spread floods the entire control with a translucent overlay regardless of its size.
**Do not** substitute `scale(0.98)`, `translateY(1px)`, or an opacity change. Remove the global
`button:active { transform: translateY(1px) }` currently in `index.css` — it conflicts.

**Focus (both a11y and the inversion idea):**

```css
.btn:focus-visible {
  box-shadow: var(--paper) 0 0 0 2px inset, var(--ink) 0 0 0 2px;
}
```

An inner ring in the ground color and an outer ring in the ink color — legible on any surface,
in either theme, with zero hue. This replaces the yellow `:focus-visible` outline in `index.css`.

**Sizes** — these are the §4 control tokens, not free numbers:

| Size | Height | Padding | Used for |
| --- | --- | --- | --- |
| `sm` | `--control-sm` 32px | `px-3` | table toolbars, filter chips, inline actions |
| `default` | `--control-md` 36px | `px-3.5` | everything else |
| `lg` | `--control-lg` 40px | `px-5` | hero and auth primary CTA only |
| `icon` / `icon-sm` | square at 36 / 32px | — | icon-only controls |

Text stays 13px at every size — `lg` is a taller target, not louder type. Only the
Every variant is 400, the primary included; a solid fill is emphasis enough.

**Never `active:scale()`.** A transform press contradicts constraint 6 and
fights the inset flood; if both are present the scale wins and the flood is
invisible.

### 6.2 Nav items and menus

**Nav item (in the black header):** pill, `rounded-full`, padding `10px 12px`, 14px/500,
`transition: background-color 200ms var(--ease-flat)`. Hover fills with `--surface` **inside the
inverted context** (so: near-black `#1a1a1a` fill on the black bar) and the label goes to full
`--ink` of that context. No underline, no color shift, no scale.

**Dropdown / popover panel:** paper with a hairline, so it matches the inputs that open it.

```css
background: var(--paper);
border: 1px solid var(--line);
border-radius: var(--radius-control);   /* 8px */
box-shadow: var(--shadow-menu);         /* 0 4px 16px rgba(0,0,0,.16) */
padding: 8px 0;
transition: opacity var(--dur-menu) var(--ease-menu),
            transform var(--dur-menu) var(--ease-menu);
```

Entrance: `opacity 0 → 1`, `translateY(-4px) → 0` in 100ms. Menu items are full-width rows,
`32px` tall (`--control-sm`), `padding-inline: 12px`, 13px/400, hover `background: var(--surface-hover)`. The
active/current item follows the inversion rule (§1.1). No checkmark colors, no nested flyouts
deeper than one level.

**Mobile menu:** full-screen sheet on `--paper`, items stacked at 18px/400 with `--line` dividers,
close affordance top-right, no slide-in from the side.

### 6.3 Inputs

**One input, everywhere.** Regular bordered fields on paper — not Uber's borderless-on-gray
group. Uber can afford a bespoke hero input because its hero form is the entire product; this app
puts the same fields in the hero, in auth, and in twelve dashboard forms, so a hero-only
treatment reads as two different design systems on one site.

```
h-(--control-md) w-full rounded-(--radius-control)
border border-(--line) bg-(--paper)
px-3.5 text-sm text-(--ink) placeholder:text-(--muted)
hover:border-(--line-strong)
focus-visible:border-(--ink) focus-visible:shadow-[var(--ink)_0_0_0_1px_inset]
disabled:border-(--line) disabled:bg-(--surface) disabled:text-(--disabled-fg)
```

- **`--control-md` (36px), every input, every context** — hero, auth, and dense dashboard forms
  alike. Do not introduce a second height, and do not write the pixel value: `h-(--control-md)`
  so the whole app moves together. `--control-sm` exists only for menu rows and table toolbars.
- **One input treatment, not two.** A borderless field on a `--surface` fill is a second design
  system; on a screen that also shows the bordered field it reads as a bug. Bordered on paper,
  everywhere.
- Labels sit above at 13px/400 (`field-label`), flush with the field's left edge — no indent.
  Helper text below at 12px/400 `--muted`. Input text and placeholders are 13px.
- **Error state without color:** `--ink` border + 1px inset ring, plus a message row with a
  warning icon and 12px text. Never a red border.
- `ui/input.tsx`, `inputs/Input.tsx`, `TelInput`, `PlaceSearch`, `Select`, `Textarea`, and
  `DatePicker` must all render this exact treatment. When you change one, change all seven.
- **Labels are `field-label` / `type-label`.** Not `text-sm font-normal text-(--ink)` written out
  at each call site — that spelling drifts and half of them end up at the wrong weight.
- **No `!important` in a call site's `className`.** An override that has to shout means the
  component and the call site disagree about the design; fix the component. It also silently
  kills the `:hover` and `:focus-visible` styles it outranks.
- The phone field's country prefix is a `--surface` cell with a `--line` right divider and
  `--muted` text. It is not a filled block — never paint it with `--muted` as a background.

### 6.4 Surfaces

**A card is separated from the page by a surface step OR a hairline — never both.**
A `--line` border drawn around a `--surface` fill is a box around a box: the fill
has already done the separating, and the border only adds a second edge for the
eye to resolve. Three treatments exist and there is no fourth:

| Treatment | Utility / `Card` variant | Ground | Border | Use |
| --- | --- | --- | --- | --- |
| Framed | `card-framed` / `variant="framed"` | `--paper` | `1px --line` | default for content |
| Quiet | `card-quiet` / `variant="quiet"` | `--surface` | **none** | stats, inert grouping |
| Inverted | `invert-surface` / `variant="inverted"` | `--ink` | none | one per page, §1 |

- **Card padding** is 20px (`p-5`); 16px (`p-4`) for dense dashboard tiles.
- **Hover, only if interactive:** `card-interactive` darkens the edge to `--ink`
  (framed) or steps the fill to `--surface-hover` (quiet). No lift, no shadow, no scale.
- **A hover that changes the ground must change the foreground with it.** An
  icon chip that goes `group-hover:bg-(--ink)` while its glyph stays `text-(--ink)`
  renders a black icon on black. Every hover that repaints a background needs the
  matching `group-hover:text-*` — check both directions, light and dark.
- **`invert-surface`, not `bg-(--ink) text-(--paper)`.** The utility swaps the
  tokens locally, so children, focus rings, `--muted` text, and — the reason this
  matters — `::selection` all keep working inside the black region without
  special-casing. A hand-painted ink surface leaves `--ink` black, so selecting
  text on it draws a black highlight on black and the selection is invisible.
  This applies to chips too: `ui/badge` default and the tooltip carry `invert-surface`.
  Status labels are the exception: see §2.2.
- **Modal:** panel `--paper`, `rounded-[--radius-card]`, `--shadow-modal`, max-width 560px,
  scrim `--overlay`; enter with opacity + `translateY(8px)` over 200ms.
- **Table:** header row 12px/400 `--muted` uppercase-free at `--control-sm`, `--line` bottom
  border; body rows 13px/400, 40px tall, cells `px-3 py-2`, hover `--surface`, selected row per §1.1; zebra via
  `--surface-sunken` only in tables over 10 rows. No vertical rules.
- **Menu / popover panel:** `--paper`, `1px --line`, `--shadow-menu`, rows at `--control-sm`.
  Every panel in the app — select, dropdown, combobox, date picker, place search — is this one
  treatment. A borderless panel on `--surface` is the same second-design-system problem as the
  borderless input.
- **Toast (sonner):** `--paper` panel, `--line` border, `--shadow-menu`, icon + text, no colored
  variants — success/error differ by icon and copy.

### 6.5 Images

Flat, `rounded-[--radius-card]`, `object-cover`, explicit aspect ratio (`4/3` or `1/1`) to prevent
layout shift. **No gradient scrims, no color overlays.** If text must sit on an image, put it in an
inverted solid chip (`--ink` fill, `--paper` text, `--radius-pill`) anchored in a corner.

---

### 6.6 Page structure (signed-in app)

Every signed-in page is built from the primitives in
`client/src/components/layout/InternalPage.tsx`. Do not hand-roll a header,
card or key-value grid.

- **`PageHeader`**: breadcrumb to the parent list (instead of a Back button),
  `type-page-title`, the status badge **once** beside the title, an optional
  one-line `facts` row (amount, date, owner) and the actions on the right with
  the primary action last. No eyebrow. A `description` only when it tells the
  user something they can act on.
- **`Section`**: a framed block with a 14px title and optional actions. The one
  container for content; `flush` for tables and maps that run to the edge.
- **`KeyValueList`**: every "label: value" in the app. 12px muted label, 13px
  value; `rows` for side columns, `grid` for main columns. Empty values are
  omitted.
- **`DetailLayout`**: main column and a narrower side column on large screens.
- **`DetailState`**: the loading, not-found and error state of a detail page.
- **`StatStrip`**: a row of plain numbers on the dashboard and above a list
  (riders, billing). Never on a detail page.
- **`PageTabs`** (`components/layout/PageTabs.tsx`): links between sibling
  pages of one area, under the header. The current page is inverted, like the
  selected sidebar item. Each tab is its own route, never local state.

Rules for detail pages:
- Every field appears once. Status lives in the header, not again in a card or
  a stat row; there are no stat-card rows on detail pages.
- No raw UUIDs, enum values or provider codes; map them to words.
- A linked record (order, payment, user) is a link.
- A section with nothing to show does not render.

Rules for the dashboard: plain numbers, one chart, one list of what needs
attention. No greeting, no icon tiles, no sparklines, no decorative panels.

Motion in the signed-in app answers an action (a menu opening, a dialog, a
confirmation). Sections and pages do not fade in.

### 6.7 Navigation and loading

The sidebar is defined once in `client/src/constants/navigation.constants.ts`
(`SIDEBAR_SECTIONS`). It is 240px wide (64px collapsed) and made of labelled
sections that are always open: Operations, Riders, Businesses, Company,
Finance, People. A heading is 12px, muted, sentence case, weight 400. Each
item lists the roles that see it; a section with nothing visible for a role is
not rendered. The active item is the deepest path that matches the URL, so
`/riders/attendance/42` highlights Attendance.

URLs are short nouns, one area per top-level path: `/riders`,
`/riders/attendance`, `/tracking`, `/plans/:id`, `/organizations/:id`,
`/company`, `/billing/:orgId`. Filters live in the query string so a view can
be linked and Back works. When a path changes, the old one gets a
`RedirectWithParams` in `routes/Router.tsx`; links in emails and WhatsApp
messages must keep working.

A page does one job. When a page grows a second one, split it into sibling
routes joined by `PageTabs`, or into a list and a detail page.

Loading shows the shape of what is coming: `DetailState loading` for detail
pages, `isLoading` on `Table`, and the skeletons in `components/skeletons/`
everywhere else. Pages load on demand behind a skeleton fallback. A spinner is
only for an action in place: a button, or an inline select.

## 7. Interaction recipes (copy verbatim)

### 7.1 Press
See §5.1 — `box-shadow: <overlay> 999px 999px 0 inset` on `:active`.

### 7.2 Focus
See §5.1 — double ring, inner `--paper` inset, outer `--ink`.

### 7.3 Hover fill
`transition: background-color 200ms cubic-bezier(0,0,1,1)` — deliberately linear, so it reads as
instant and mechanical rather than eased and soft.

### 7.4 Animated link underline

Uber grows this underline with `background-size` on a `linear-gradient`. This system has no
gradients, so the same motion comes from a pseudo-element — identical result, nothing to smuggle
past the gradient check.

```css
.link-sweep {
  position: relative;
}
.link-sweep::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  bottom: -2px;
  height: 1px;
  background-color: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--dur-sweep) var(--ease-glide);
}
.link-sweep:hover::after,
.link-sweep:focus-visible::after { transform: scaleX(1); }
```

Thickness stays 1px. The 500ms glide is what makes it read as Uber rather than as a generic
hover underline — do not shorten it to 200ms.

### 7.5 Arrow nudge

```css
.link-arrow:hover [data-slot="icon"] { transform: translateX(12px); }
[data-slot="icon"] { transition: transform 200ms var(--ease-glide); }
```

Applies to "Learn more →" style links only. This is the **only** permitted hover transform in the
system; the global `img, svg { transition: transform }` rule in `index.css` must be removed so
images stop moving on hover.

---

## 8. The hero

Uber's split, Peekaboo's content, this system's inputs. Left column is copy and the booking form;
right column is the product visual.

```
┌───────────────────────────── container 1280 ─────────────────────────────┐
│  [ Personal | Business ]  ← segmented pills, active = inverted           │
│                                                                          │
│  ◎ Kigali, RW · Change city   ← 14px muted, pin icon; link-sweep on the  │
│                                  "Change city" control                   │
│  Send anything,                          ┌────────────────────────────┐  │
│  anywhere in Kigali.                     │                            │  │
│  ← 36→52px, weight 500, no tracking      │   route card: street grid, │  │
│                                          │   dashed route, pickup ring,│ │
│  One-line subhead, 16px/400, --muted,    │   drop-off square, rider   │  │
│  max 46ch.                               │   dot mid-route            │  │
│                                          │  [● Rider on the way  12m] │  │
│  ┌───────────────┐ ┌───────────────┐     └────────────────────────────┘  │
│  │Pickup location│ │Drop-off loc.  │  ← 2×2 grid of REGULAR inputs,      │
│  ├───────────────┤ ├───────────────┤     48px, bordered, labels above    │
│  │Pickup phone   │ │Recipient phone│                                     │
│  └───────────────┘ └───────────────┘                                     │
│                                                                          │
│  [ Book delivery ]  │  Track an order    ← 48px primary, 1px divider,    │
│                                             text link                    │
│  2 active customers · Verified riders · Kigali-wide  ← 13px --muted      │
└──────────────────────────────────────────────────────────────────────────┘
```

**Specification**

- Grid `lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]`, `gap: 64px` at lg, items centered.
  Single column below `lg`; the route card is hidden below `lg` rather than stacked, because it
  is atmosphere, not information.
- Section padding `40px` top / `56px` bottom, `56px / 80px` at lg. The hero is sized by its
  content — **never** `min-h-[calc(100vh-7rem)]`. The whole thing fits above the fold at 1280×720
  and that is the point.
- Background is flat `--paper`.
- The **eyebrow is deleted**. "Same-day delivery in Kigali" as a tracked-out micro-label above a
  headline that says the same thing is decoration restating content.
- Headline: two lines maximum, weight 500, no tracking, no colored span.
- The form is a 2×2 grid of the standard 48px input (§6.3) — four fields, four identical boxes.
  No gray group, no dot-and-square rail, no `<details>` disclosure.
- CTA row: 48px primary button, a 1px `--line` vertical divider, then a text link. This is Uber's
  "See prices │ Log in to see your recent activity" arrangement.
- Trust indicators: one plain text row, `·` separated. No chips, no icons, no cards.
- Entrance: the left column fades and rises 8px over 200ms, once. No stagger cascade.

**The route card is the signature element.** It is the one place the page is allowed to be
interesting, and it earns its place by being the product: the same route rendering the tracking
screen uses, in the same monochrome, showing a real Kigali trip mid-delivery. It replaces the
2.3MB 12573×12573 logo JPEG that was previously stretched into the hero's right column.

**Retired:** the three.js `HeroScene`. A WebGL scene cannot honour no-gradient / no-hue without
collapsing into a flat rectangle. `BusinessScene.tsx` and its use in `AuthPageShell.tsx` go with
it, then `three`, `@react-three/fiber`, and `@react-three/drei` leave `package.json`.

## 9. Migration plan

Work in this order; each step leaves the app in a runnable state.

**Step 1 — tokens.** Rewrite `client/src/index.css` per §1, §2.1, §3, §4. Delete: the yellow
ramp, all three `@utility font-ui` blocks, the `*` font-family/font-size rules, the
`button:active { transform }` rule, the `img, svg` transform transition, `hover-glow`,
`hover-lift`, and the yellow `::selection` and `:focus-visible` rules. Add: `.invert-surface`,
`.link-sweep`, `.link-arrow`, `.tabular`.

**Step 2 — primitives.** `components/ui/button.tsx` (§5.1), then `input.tsx`, `select.tsx`,
`textarea.tsx`, `dropdown-menu.tsx`, `navigation-menu.tsx`, `tabs.tsx`, `badge.tsx`, `card.tsx`,
`table.tsx`, `dialog.tsx`, `sonner.tsx`.

**Step 3 — purge.** Known counts from the current tree:

| Target | Count | Action |
| --- | --- | --- |
| `font-semibold` | 129 | → `font-normal` |
| `font-bold` | 20 | → `font-normal` |
| `font-extrabold` | 7 | → `font-normal` |
| `text-secondary` | 24 | → `text-foreground` or `text-[--muted]` |
| `bg-secondary` | 22 | → `bg-[--surface]`, or inverted fill if it marked selection |
| `peekaboo-yellow` | 12 | → remove; if it marked state, apply §1.1 |
| `gradient` | 8 across 6 files | → flat `--surface` or `--paper` |

Gradient files: `containers/navigation/AuthenticatedNavbar.tsx`,
`pages/home/components/ImageSlot.tsx`, `pages/auth/AuthPageShell.tsx`,
`pages/common/UnauthorizedPage.tsx`, `pages/common/NotFoundPage.tsx`,
`pages/batches/ImportBatch.tsx`.

**Step 4 — hero** (§7). **Step 5 — public pages** (services, about, contact, legal, public order
tracking). **Step 6 — dashboard** (sidebar, navbar, metric cards, charts, tables, modals).

---

## 10. Verification

Run these from `client/`. Every one MUST return zero matches.

```bash
grep -rEn '\-\[--[a-z-]+\]' --include='*.tsx' src
```
```bash
grep -rniE "gradient|\\\\000067" --include='*.tsx' --include='*.css' src
```
```bash
# Anchored on the utility values — a bare `tracking-` also matches identifiers
# like mapId="users-tracking-map".
grep -rEn 'tracking-(tighter|tight|normal|wide|wider|widest|\[)' --include='*.tsx' --include='*.css' src
```
```bash
grep -rEn "font-(semibold|bold|extrabold|black)|font-\[?[6-9]00" --include='*.tsx' src
```
```bash
grep -rEn "peekaboo-yellow|#edb100|#ffc400|#ffd900|secondary-[0-9]{2,3}" --include='*.tsx' --include='*.css' src
```
```bash
grep -rEn "font-mono|IBM Plex|Space Grotesk|Google Sans|ui-monospace" --include='*.tsx' --include='*.css' src
```
```bash
grep -rEn "#[0-9a-fA-F]{3,6}|rgb\(|oklch\(" --include='*.tsx' src
```

The last one enforces "tokens, never literals" in components — hex belongs in `index.css` only.
It currently matches **162 lines**, so treat it as the long tail of Step 6 rather than a blocker
on Steps 1–4; the first four greps must be clean before the hero ships.

### Acceptance checklist

- [ ] `grep -rE '\-\[--[a-z-]+\]'` returns nothing — no silently-dropped Tailwind classes.
- [ ] Every color in a rendered screenshot is white, black, or a neutral gray.
- [ ] No page stacks two full-bleed black surfaces; heroes and sidebars are on paper.
- [ ] Every input on every page is the same 48px bordered field.
- [ ] No `tracking-*` class and no uppercase label outside language codes.
- [ ] Toggling dark mode inverts the page; no element becomes unreadable or keeps a light panel.
- [ ] No text on the site renders above weight 500, and 500 appears only on titles and the primary button.
- [ ] Every button presses with the inset flood, not a movement.
- [ ] Every focusable control shows the double ring on keyboard focus, on both themes.
- [ ] Selected tab, current nav item, and checked box are all filled inverted — and nothing else is.
- [ ] Body text is ≥ 4.5:1 against its ground; `--muted-weak` appears only at ≥ 18.66px or on
      non-text.
- [ ] Every status shows its label text, never a fill alone (§2.2).
- [ ] `prefers-reduced-motion` kills every transition and transform.
- [ ] One font family loads in the network panel: DM Sans.

---

## 10.1 Additional greps

```bash
grep -rEn 'text-\[(9|10|11|12)px\]' --include='*.tsx' src              # below the 12px floor
```
```bash
grep -rEn '\bh-(8|11|12|14)\b' --include='*.tsx' src                    # off the control scale
```
```bash
grep -rn 'active:scale' --include='*.tsx' src                          # transform press
```
```bash
grep -rEn '[a-z-]+-\[(color:)?var\(--[a-z-]+\)\]' --include='*.tsx' src  # verbose token form
```
```bash
# A RESTING --surface fill that also carries a hairline. `hover:bg-(--surface)`
# and `disabled:bg-(--surface)` are state colours — those elements still need
# their resting border, so the negative lookbehind matters.
grep -rEn 'className="[^"]*(^|[^:-])bg-\(--surface\)[^"]*border border-\(--line\)' --include='*.tsx' src --exclude-dir=ui
```
```bash
grep -rn '!border-\|!bg-\|!text-\|!rounded-\|!font-' --include='*.tsx' src   # call-site overrides
```

Each must return nothing, except the last, where the only survivors may be
width overrides on a modal panel.

---

## 11. Notes for the implementing agent

- When a component's meaning depended on hue, replace it with **icon + label + inversion**, then
  re-read the screen and confirm it still parses at a glance. If it does not, the fix is more
  spacing or a clearer label — not a reintroduced color.
- Prefer deleting a decorative element over restyling it. This system's character comes from
  restraint; a monochrome version of a busy component is still a busy component.
- Do not add a new token, radius, duration, or font weight without adding it to this document in
  the same change.
