# Design system governance

Status: initial pilot contracts, tracked by [#23](https://github.com/RikardEkstam/rikardekstam-site/issues/23). This document specifies technical component invariants; it does not approve visual changes or replace the authoritative project specification referenced in [AGENTS.md](../AGENTS.md). If a conflict is found, stop and resolve it against the approved decision and reference rather than silently changing the design.

## Decision map

| Need | Existing implementation | Contract |
| --- | --- | --- |
| Shared page shell, header, navigation, footer and metadata | [Base.astro](../src/layouts/Base.astro) | DS-001 |
| Brand stripe signature | [Stripes.astro](../src/components/Stripes.astro) | DS-002 |
| Section heading and rule | [SectionTitle.astro](../src/components/SectionTitle.astro) | DS-003 |
| Featured published project on the homepage | [FeaturedProjectCard.astro](../src/components/FeaturedProjectCard.astro) | DS-004 |
| Ordinary project card | [ProjectCard.astro](../src/components/ProjectCard.astro) | Existing component; inventory usage before changing |
| Project detail / hub | [ProjectHub.astro](../src/components/ProjectHub.astro) | DS-005 |
| Company or IP editorial hub | [EditorialHub.astro](../src/components/EditorialHub.astro), [EditorialRelated.astro](../src/components/EditorialRelated.astro) | DS-006 |
| Hub listing and empty state | [HubIndex.astro](../src/components/HubIndex.astro) | Existing component; preserve URLs and empty states |
| Brand artwork or icon | [Art.astro](../src/components/Art.astro), [BrandIcon.astro](../src/components/BrandIcon.astro) | Reuse existing visual vocabulary |

The tree also contains [HubDetail.astro](../src/components/HubDetail.astro). Check actual consumers before changing, deprecating or removing any component. The homepage contains preview-only example cards; those are not a second production card variant.

## Component contracts

### DS-001 — Shared shell

- Reuse Base for page metadata, global styles, accessible skip link, main navigation, shared footer and canonical URLs.
- Render navigation from available published content and preserve the existing noindex and preview behavior.
- Keep the approved shared header/footer geometry; a local hub feature must not redesign either.
- Verify navigation, keyboard focus, metadata, one main landmark and responsive layout with representative content.

### DS-002 — Brand signature

- Preserve the five slanted stripes in the approved fixed order and base colours, independent of content category or the selected accent theme.
- Reuse Stripes and its existing small variant. Do not invent category-specific stripes.
- Verify five elements, approved order and responsive appearance. Colour source and implementation are governed by [#19](https://github.com/RikardEkstam/rikardekstam-site/issues/19); interactive theme selection is separate ([#10](https://github.com/RikardEkstam/rikardekstam-site/issues/10)).

### DS-003 — Section heading

- Reuse SectionTitle for the established slanted heading treatment, decorative double slash, rule and optional label.
- Preserve the semantic heading level and decorative treatment; decorative slashes must remain hidden from assistive technology.
- Keep long titles and labels within the viewport. Apply the approved accent roles, not page-specific palette overrides.
- Verify heading structure, geometry, contrast and wrapping.

### DS-004 — Featured project card

- Reuse FeaturedProjectCard for published projects on the homepage. Preserve its single link to the project hub, angled title, chamfered frame and inner silhouette, image area and description.
- Support real images and the established missing-image fallback; preserve the full relevant image subject. Long titles and descriptions may wrap rather than overflow.
- Do not replace the card with the ordinary rectangular listing card or silently change its geometry to fit another page.
- Existing colours are subject to the approved palette migration in #19; the contract does not freeze superseded literal values.
- Verify the populated and missing-image cases, long title, link target, geometry and keyboard accessibility against the approved reference.

### DS-005 — Project hub

- Reuse ProjectHub and the shared shell, heading and stripes.
- Preserve the approved section order and asymmetrical/equal featured-content variants where supported by actual content.
- Show intro video, episodes, journal, progress, resources, lessons/results and related content only when the corresponding data exists. The intro video and selected entries must resolve to the hub's published entries.
- Preserve direct URLs, update anchors, navigation from the homepage and optional section navigation. Never manufacture statuses, dates, episodes or results.
- Verify populated, empty and stress cases, section order, anchor targets, image/no-image cases and responsive layouts.

### DS-006 — Company and IP hubs

- Reuse EditorialHub, EditorialRelated and the shared shell. Preserve the approved distinct company and IP content order, optional sections and anchor behavior.
- A company hub describes the author's role and related work, not a duplicate commercial sales site. An IP hub displays concept, works and related content when available; do not infer ownership.
- Preserve real published relationships and official links. Use the existing visual vocabulary rather than a separate colour category.
- Verify populated and sparse examples, navigation, links and layout at supported viewport widths.

## Targeted visual checks and reference captures

The browser suite validates the featured card with no cover and a long title, plus the populated project hub's section order, anchor targets, and both the video-led and equal-card featured grids. It checks the wide 1440 px grid and the 375 px stack. The existing suite retains its overflow and accessibility checks at all five supported widths, including empty and stress cases. The new fixtures are generated only in the temporary browser-test build, not in site content.

Run `npm run test:browser -- --project=production --grep "design contracts"` to reproduce full-page homepage and hub reference captures. These captures are **review candidates**, not checked-in or approved pixel baselines. Do not generate or update an expected screenshot from today's output as a substitute for approving a reference.

After explicit approval, stage the six approved PNGs in a read-only private directory. Set `DESIGN_BASELINE_DIR` to that absolute path and rerun the same command with the same Playwright Chromium, system fonts and rendering environment. The comparison mode rejects missing references and checks for zero differing pixels under that renderer; it does not refresh expected PNGs. Do not use snapshot update flags. Actual and diff outputs stay in local test results. Without the directory, CI still enforces the structural checks and produces candidates; it does **not** claim a pixel comparison. Keep fixture images/readbacks out of public release artifacts.

## Global constraints

- DS-007 — Use semantic tokens and approved exceptions for accent and neutral colours. The official palette and the migration inventory belong to #19. Do not add a competing palette or duplicate token definitions. Decorative artwork, third-party logos, status colours and accessible functional exceptions require appropriate handling. The plain-stylesheet token check below applies to DS-007; computed styling and other file formats still require review.
- DS-008 — Preserve approved visual references. Changes to shared geometry, tokens, component variants or page contracts require impact analysis, linked approval and relevant regression checks. Update screenshot baselines only for explicitly approved visual changes; never to hide a failure.
- DS-009 — Preserve production/preview isolation. No draft/private content, credentials, or verification-only fixtures may enter production changes or public artifacts. Keep the existing verification and merge requirements in AGENTS.md.

## Verification coverage (initial source inspection)

| Rule | Existing evidence in repository | Gap to close |
| --- | --- | --- |
| DS-001 | Browser checks for page headings, skip-link focus, navigation and overflow; build/content tests | Explicit shared-shell invariants and approved visual baseline |
| DS-002 | Stripe markup and existing page screenshots | Explicit count, order, approved colours and geometry assertions |
| DS-003 | General browser accessibility and overflow tests | Targeted heading/label/wrapping and visual checks |
| DS-004 | Browser test checks card link, frame, inner surface, image, copy, title wrapping and background colour | Missing-image and long-title fixtures, approved geometry baseline; update obsolete colour assertions in coordination with #19 |
| DS-005 | Browser checks for full, empty and stress project pages, long links, missing image, navigation and overflow; full-page screenshots | Explicit ordered sections, feature variants and automated comparison to approved baseline |
| DS-006 | Browser checks for company/IP pages, headings, accessibility and overflow | Full/sparse variants, section order, anchor checks and baseline coverage |
| DS-007 | [Token mapping](../docs/colours.md), parser-based check for plain stylesheets, and policy regression tests | Inline styles and assets, token role correctness, contrast and visual review |
| DS-008 | Full-page screenshots in browser tests; separate review evidence required by AGENTS.md | Screenshot comparison against an approved, reproducible baseline; prove detection with a safe intentional regression |
| DS-009 | Verify workflow rejects illustrative preview branch and verification-only marker; existing agent instructions | Preserve those checks and record exact-head review; do not treat marker detection as comprehensive secret scanning |

Sources: [browser checks](../tests/browser/site.spec.mjs), [fixture setup](../tests/browser/fixtures.mjs), [global styles](../src/styles/global.css), [reference styles](../src/styles/reference.css), [Verify workflow](../.github/workflows/verify.yml). This is an inspection of source, not a successful execution report or proof that every listed invariant is enforced.

## DS-007 — Colour token check

Run `npm run check:colours` for a standalone check, or `npm run verify` for the same check in the existing CI workflow. The check parses all plain `src/**/*.css` files and reports file, line and column. It rejects literal hex paint, direct colour constructors and static named colours in common paint declarations, including inside gradients and token fallbacks. Use a semantic token, or mix tokens with `color-mix()`. Inherited, absent, transparent and system paint values are not palette overrides.

Literal hex is allowed only for the existing named palette definitions at the top-level `:root` in `src/styles/colours.css`, including the existing status signal and black/white foreground tokens. An additional override of one of those definitions is not exempt. See the [approved mapping and existing exceptions](../docs/colours.md) rather than introducing another palette. The checker does not inspect Astro style blocks or attributes, metadata, SVG, images, syntax themes, computed colour/contrast, or approved visual baselines. Review those separately when affected; this check is not a publication or secret scan.

## Working order

1. Read the authoritative project specification, applicable contracts and the issue scope.
2. Select existing components; document new component or variant needs in the issue rather than silently broadening shared components.
3. Implement within scope, preserving unaffected surfaces.
4. Run existing checks on the current head; report missing/skipped checks and uncovered rules.
5. For visual changes, compare actual full-page preview captures with approved references and applicable baselines. Do not publish illustrative fixtures or private screenshots.
6. Review the exact diff and obtain explicit merge approval in accordance with AGENTS.md.

The pilot adds no runtime dependencies, theme code, CSS or layout changes. Approved visual baselines and broader regression coverage remain separate follow-up work under #23.