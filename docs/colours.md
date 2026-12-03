# Website colour system

[Issue #19](https://github.com/RikardEkstam/rikardekstam-site/issues/19) tracks the palette and component migration. [`src/styles/colours.css`](../src/styles/colours.css) defines the fixed palette, theme bindings and UI roles. Bind `--accent` and `--on-accent` together at the root. Orange is the default. The five signature stripes consume the fixed brand bases in green, blue, purple, red and orange order. Project and hub categories share the same palette.

## Palette and component roles

| Role | Token and use |
| --- | --- |
| Light surfaces | Cream `#f7f0e8` for the page, Paper `#fcf8f1` for raised panels and Sand `#eae4d9` for recessed panels and secondary-button hover. |
| Dark surfaces | Graphite `#191918` for the header, footer and dark sections. Graphite Surface `#242321` for raised dark cards. |
| Text | Ink `#20211e` and Muted `#65655e` on light surfaces. Cream and Muted Inverse `#c9c7bd` on dark surfaces. Inline article links use Ink with an underline. |
| Dividers and control boundaries | Border `#d9d2c5` and Border Inverse `#55554d` for decorative dividers. Muted or Muted Inverse for functional borders and focus. |
| Base | Logo and section slashes, filled ribbons, primary buttons, active header underline. Filled text is black in green, blue, red and orange and white in purple. |
| Light | Project frames, image dividers, accents and text selection. Selection uses black text for all five colours. |
| Hover | Primary buttons and featured-project title ribbons when hovered. Secondary controls use Sand, and text links can indicate hover by underlining. |
| Keyboard focus | 3 px outline on ordinary controls. Shaped update and company cards use a 3 px inset focus indicator. The project video link uses a two-tone ring on the play glyph over the photo. The skip link, header, footer and article copy control use the dark-surface indicator. |
| Progress | The done fill keeps the fixed orange status colour and black check. Current uses a double neutral border. Every stage includes a visible text label. The legacy green signal keeps its original colour. |

| Accent | Base | Light, rounded | Hover, rounded | Filled text |
| --- | --- | --- | --- | --- |
| Green | `#67ac30` | `#7eb84f` | `#5d9b2b` | Black |
| Blue | `#148ad1` | `#379cd8` | `#127cbc` | Black |
| Purple | `#9552b2` | `#a56cbe` | `#864aa0` | White |
| Red | `#ed4e43` | `#f0695f` | `#d5463c` | Black |
| Orange | `#ff951f` | `#ffa541` | `#e6861c` | Black |

Light mixes 85% Base with 15% white and Hover mixes 90% Base with 10% black, both in sRGB. CSS retains fractional channels until the paint stage.

## Gradient and contrast checks

| Component | Stops and foreground | Minimum contrast |
| --- | --- | --- |
| Homepage primary action | 110° sRGB fade above Base. Transparent at 35% to black at 6% opacity at 100%. The hover state uses solid Hover. Text follows the filled foreground. | 5.01:1 across all resting stops and 4.65:1 on hover, both blue. Orange is at least 8.47:1 resting and 7.78:1 on hover. |
| Homepage catchphrase, featured labels and hub kickers | Solid Base and the filled foreground. Featured labels use solid Hover on hover. | 5.09:1 on Base and 4.65:1 on Hover across the five themes. |
| Header and section plates | 110° Graphite to Graphite Surface with Cream text. The header uses Base for the active underline. | 13.90:1 for text. The active underline reaches 3.09:1 or higher across the five themes. |
| Footer | 100° Graphite Surface to Graphite with Cream text and Muted Inverse disclosure. | 13.90:1 and 9.26:1 respectively. |
| Section rule | 90° sRGB, Light at 0% to fully transparent at 100%. End cap uses Base at 35% opacity. | Decorative. |
| Legacy hero shade | 0° Graphite at 85% opacity and 110° Base at 15%, both fade to transparent by 70%. | The selector has no current page markup. The current hero photograph uses a Light edge and the site text stays on its own surface. |
| Light-surface text, control borders and focus | Ink on Cream, Muted against Paper, Cream and Sand. | 14.32:1 for Ink on Cream. Muted gives 5.55:1, 5.20:1 and 4.64:1 respectively. |
| Dark-surface text and focus | Cream and Muted Inverse against Graphite and Graphite Surface. | 13.90:1 and 9.26:1 respectively. |
| Text selection | Black on Light. | 5.48:1 or higher. |

Ratios use the [WCAG relative luminance formula](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio). The browser regression tests exercise the rendered Base, Light, Hover, gradient stops, stripe order and keyboard focus. Decorative dividers, the small slashes accompanying text and accent frames do not carry the meaning of controls or statuses.

## Inventory and migration

The inventory is against `9a651a7`, the starting `main` commit. It covers tracked text sources, including styles, Astro markup, SVG, configuration and test expectations. Reused colour values are grouped by their resulting role. Physical images keep their embedded colours.

### `src/styles/global.css`

The former root aliases `--paper` (`#f5f0e7`) and `--orange` (`#fa741b`) depended on later CSS overrides. Page surfaces now use `--surface`, inverse text uses `--text-inverse`, and the accent follows the component role. The old `--ink` (`#20211e`), `--muted` (`#65655e`) and `--line` (`#d9d2c5`) are now palette values with named roles. The old `#191a18` foreground on primary controls specifically becomes `--on-accent`. The selection foreground is black on Light.

| Previous CSS value | Replacement |
| --- | --- |
| `#005db5` | `--focus-ring` |
| `#ffc38a` | `--selection-background` |
| `#191a18`, `#2b3025` | `--surface-dark` |
| `#55554d`, `#3c4134`, `#7c805f`, `#ffffff24`, `#3d3f38`, `#5c5d55` | `--border-inverse` |
| `#c9c7bd`, `#ffa869`, `#bbbfae`, `#b9c1a7`, `#c5c7bd`, `#b0b2a8` | `--text-muted-inverse` |
| `#575950`, `#a5967f`, `#6a6255`, `#5e644f`, `#706b5e`, `#797768`, `#626459`, `#bc4b06`, `#56594f`, `#4f534a` | `--text-muted` |
| `#ff964d` | `--accent-hover` |
| `#e9e0d2`, `#eae4d9`, `#e6dfd2`, `#eae3d5`, `#eee8dc`, `#ede7db` | `--surface-recessed` |
| `#67ac30` | `--brand-green` |
| `#148ad1` | `--brand-blue` |
| `#9552b2` | `--brand-purple` |
| `#ed4e43` | `--brand-red` |
| `#ff951f` | `--brand-orange` |
| `#57422e`, `#22251f`, `#303844` | `--surface-dark-raised` |
| `rgba(21, 20, 15, 0.85)` | `color-mix(in srgb, var(--surface-dark) 85%, transparent)` |
| `rgba(255, 129, 25, 0.15)` | `color-mix(in srgb, var(--accent) 15%, transparent)` |
| `#fff8e9`, `#e0e4ce`, `#fff` | `--text-inverse` |
| `#ffffff4d` | `color-mix(in srgb, var(--text-inverse) 30%, transparent)` |
| `#d79967` | `--accent-rule` |
| `#acd262` | `--status-signal` |
| `#8a8e7b`, `#697381` | `--border-functional-inverse` |
| `#f0eadf` | `--surface-raised` |
| `#978c79`, `#aea28e` | `--border-functional` |
| `#d8a67f` | `--accent-light` |
| `#9b3c05`, `#a64006` | `--text` |
| `#d2c6b2` | `--border` |
| `#3322110d` | `color-mix(in srgb, var(--surface-dark) 5%, transparent)` |

### `src/styles/reference.css`

Removed the duplicate root `--paper` (`#f7f0e8`) and `--orange` (`#ff790c`) overrides. The darker ribbons and mobile-only label fill converge on the approved Base and paired foreground. The old project-frame hover switches to Hover on the label while the frame stays Light. The end cap derived from `#d97a3c` uses the translucent Base described above.

| Previous CSS value | Replacement |
| --- | --- |
| `#191918`, `#151616`, `#171817` | `--surface-dark` |
| `#22221f`, `#29221b`, `#2c2927`, `#242321`, `#20221f` | `--surface-dark-raised` |
| `#ed740f`, `#e36200`, `#d95b00`, `#ed7d13`, `#dc6e1d`, `#bf4d00` | `--accent` |
| `#e68c23`, `#e88823`, `#fa7718`, `#d97a3c`, `#e29b51`, `#f7b56d`, `#fa760b`, `#fa780c`, `#da7a2b` | `--accent-light` |
| `#f2f1e8`, `#f9f3e9` | `--text-inverse` |
| `#080909`, `#191a18`, `#191916`, `#20211e` | `--text` |
| `#fff` | `--on-accent` |
| `linear-gradient(110deg, #dc6000, #cc5000)` | `var(--accent) var(--accent-button-gradient)` |
| `#32312e` | `--border-functional` |
| `#fbf7ed`, `#f8f3eb`, `#f9f3eb`, `#f8f1e7` | `--surface-raised` |
| `#d9bd98`, `#e5b988`, `#d3d0c8` | `--text-muted-inverse` |
| `#d9b993`, `#e1ae7b`, `#d6c9b7`, `#e3d9cc` | `--border` |
| `#665442`, `#725d46`, `#944008`, `#605648` | `--text-muted` |
| `#fff9ee`, `#fff8e9` | `--surface-recessed` |
| `#3b3a35` | `--border-inverse` |
| `#0006` | `color-mix(in srgb, var(--black) 40%, transparent)` |
| `#161614b3` | `color-mix(in srgb, var(--surface-dark) 70%, transparent)` |
| `#005db5` | `--focus-ring` |
| `#b84a00` | `--accent-hover` |

### Other files and intentional exceptions

| Source | Mapping or reason |
| --- | --- |
| `ProjectHub.astro` | The old `#c9ab8b` becomes Border on light panels and Light on dark project cards. Play uses Cream over Graphite in place of white on `#20211e`. Dark card secondary text `#ffad68` becomes Muted Inverse. Progress connector `#a7a29a` becomes decorative Border and the dot border `#827d76` becomes functional Muted. |
| `EditorialHub.astro` | The old `#c9ab8b` becomes Border. Kicker uses Base with the paired foreground. Dark cards use Graphite Surface and Cream. |
| `Base.astro`, `public/favicon.svg` | Browser metadata and the standalone SVG cannot inherit the shared CSS. Their literals intentionally mirror Graphite (`#191a18` → `#191918`) and, for the favicon slashes, orange Base (`#ff781b` → `#ff951f`). The artwork geometry is unchanged. |
| `index.astro` | Preview YouTube icon retains its independent red `#ef1313` and white glyph. Other inline glyphs use `currentColor` or `none`. |
| `astro.config.mjs` | Shiki `github-dark` keeps its independent syntax colours. The copy button uses the site’s dark-surface roles. |
| Photos, illustration sheet, social artwork and company marks | Existing source files and SVG geometry are preserved. Company marks continue to inherit their neutral foreground. Illustrative SVGs and test content on the protected verification branch belong to that branch. |
| `tests/browser/site.spec.mjs` | Literal RGB values are expected palette outputs, including Graphite Surface and all five signature accents. They provide a regression check independent of the stylesheet. |
| CSS `transparent`, `currentColor`, `none`, `Highlight` | Retained for fades, inherited paint, omitted paint and the system-controlled forced-colour focus indicator. |
