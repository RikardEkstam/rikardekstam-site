# Rikard Ekstam — In progress

A static personal site built with Astro, TypeScript, Markdown and MDX. English content, no database, no tracking and no visitor login. The site is intentionally unindexed until launch on **rikardekstam.com**.

## Develop

Use Node 26 LTS and npm (`.nvmrc`; use `nvm use 26` if using a compatible version manager). `npm ci`, then `npm run dev`. Run `npm run verify` before publishing. `npm run build` produces `dist/`.

In restricted environments, use `ASTRO_TELEMETRY_DISABLED=1` and an npm cache under a writable directory, for example `npm ci --cache /tmp/rikard-npm-cache`.

## Content workflow

1. Make a branch and copy the appropriate file from `templates/` into the content folder below.
2. Use a unique lowercase, hyphenated filename, e.g. `my-project.md`. The filename becomes its permanent URL slug; don't rename it after publication without adding a redirect.
3. Replace all example text. Keep `draft: true` until the content is ready. Omitted `draft` also means unpublished.
4. Set `draft: false`, open a pull request and review the Vercel preview. Merge after checks pass.

| Content | Location | Result |
| --- | --- | --- |
| Project | `src/content/projects/` | Project hub and index; featured projects on homepage. |
| Company | `src/content/companies/` | Company hub and index. |
| IP | `src/content/ip/` | IP hub and index. |
| Article | `src/content/entries/` | `type: article`; journal page, latest updates, RSS and related hubs. |
| Video / Short | `src/content/entries/` | `type: video` or `short`; HTTPS YouTube URL required. |
| Post | `src/content/entries/` | `type: post`; project log or standalone update page; latest updates and RSS. |

Project status is one of `exploring`, `building`, `released`, `paused`. Put project images in `public/images/`, then specify `image: /images/name.webp` and a meaningful `imageAlt`. Links use `{ label, url }` and must be HTTP(S).

Articles support headings, fenced code with language highlighting, images, tables and trusted MDX components. Use `##` and `###` for the table of contents; the template provides the page's H1. MDX is executable source: review imports and components just as you review code. The site does not accept visitor-submitted MDX.

Entries use optional arrays `projects`, `companies`, and `ip` referencing filename slugs. Projects may define `companyRelations` (company, role) and `ipRelations` (ip, role). Company project-log inheritance is limited to operated-by, developed-by and published-by. IP inheritance is limited to explicit project/IP relations. Parent-company and IP-owner relations never propagate entries automatically. All references are validated; duplicate references and unknown entry fields (including the legacy singular `project`) are rejected. Draft videos may omit the URL until publication; supplied URLs must be valid. Entries with any direct draft hub reference remain unpublished, even if the entry itself is marked public. Draft hubs and their relations are excluded from public pages. Never put secrets in a public repo. Empty collections hide navigation and sections; direct empty index visits have honest empty states.

Articles retain `/journal/{id}/`. Posts with projects use the first project in the declared array as their canonical link, `/projects/{id}/#update-{entry-id}`; they appear on all related project logs. Keep array order stable after publication. Posts without projects use `/updates/{id}/`. Videos and Shorts link directly to YouTube. The content is stored once and sorted/deduplicated in published views.

Migration: move journal files to entries, add type: article and replace project with projects: [slug] when present. Move updates to entries, add type: post and replace project with projects: [slug]. Preserve filenames, dates, drafts and project anchor IDs; resolve collisions before moving anything. The inspected deployment had empty legacy collections; check for any locally authored legacy content before merging. Roll back via Git after reviewing the diff; do not reset unrelated changes.

## Initial content

The reference project and company names appear only as explicitly labelled design examples in the temporary preview. Set DESIGN_PREVIEW=false to hide them. SITE_INDEXABLE=true always hides them. They are not content collection entries, never appear in RSS, and their buttons explain that they are examples. About copy is introductory draft copy; review it before permanent-domain launch. Contact currently points to the verified public GitHub profile, with no inferred personal email address.

The homepage uses generated artwork matching the supplied reference: a warm workshop, plant, homelab, spacecraft, notebook, landscape and gear. The image sheet is optimized to WebP and displayed as CSS crops. The original generated PNG remains outside the repository.

The secondary-page illustrative workspace image is from [Unsplash](https://unsplash.com), source `photo-1497215728101-856f4ea42174`. It is not presented as a photograph of Rikard's own workspace. Fonts are bundled locally from Fontsource (Barlow Condensed and DM Sans, SIL Open Font License).

## GitHub and Vercel

Repository: public `RikardEkstam/rikardekstam-site`; branch `main`, as created by the owner. The initial Vercel releases were uploaded directly. The existing Vercel project is now connected to this repository; use the Astro preset, Node 26, install command `npm ci`, build command `npm run build`, output `dist`. Once connected and configured, non-main branches can create previews and main can publish the temporary production address.

The Actions workflow runs type checks, a static build, isolated content integration tests and Chromium browser tests. Configure its `verify` check as required on main when repository settings are available. Verify the Vercel Git connection before relying on automatic deployments; no deployment token belongs in this repo.

Default build settings: `SITE_URL=https://rikardekstam-site.vercel.app`, `SITE_INDEXABLE=false`. Set `SITE_URL` to the actual assigned project alias if it differs. Leave previews unindexed. Noindex controls search indexing, not access; do not put private content in a public build.

## Launch on rikardekstam.com

1. Review actual projects, biography, images and contact information.
2. Add `rikardekstam.com` and `www.rikardekstam.com` in Vercel. Apply the DNS records Vercel provides; preserve unrelated DNS records, including email. Configure a permanent redirect from www to the apex.
3. Set **production only** `SITE_URL=https://rikardekstam.com` and `SITE_INDEXABLE=true`, then rebuild. Canonicals, social metadata, RSS and sitemaps use that origin. Preview builds remain `SITE_INDEXABLE=false`.
4. Verify HTTPS, redirects, metadata, links, images and RSS on the actual domain. Submit the sitemap if desired. The domain is not changed by the initial temporary deployment.
5. Roll back to the previous known-good Vercel deployment if needed; confirm automatic production domain assignment afterward.

## Verification

`npm run verify` checks types and static generation, then builds an isolated temporary content fixture: a published project/article/update, draft entries, draft-project dependencies and an invalid reference. Fixtures never enter the deployable source content or the final build.

Run `npx playwright install chromium` once, then `npm run test:browser`. The suite builds and serves two temporary sites: a design preview and an indexable production build with a sample project, article and update. Both check navigation, responsive overflow, image loading, keyboard access and WCAG A/AA issues. The production tests also follow the project log and article contents and verify code copying.

Use `npm run test:browser -- --project=preview` or `--project=production` to run one mode. Set `PREVIEW_URL` to a deployed design preview to test it instead of building locally. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an existing Chromium-based browser.

## Design

The [website colour system](docs/colours.md) records the palette, component roles, contrast and inventory of previous colours.

## Reusable agent skills

Two portable skills capture the workflows developed for this site:

- [reference-faithful-ui](.agents/skills/reference-faithful-ui/SKILL.md): implement or correct a UI against a supplied design reference, including responsive and tall-viewport behavior.
- [astro-static-release](.agents/skills/astro-static-release/SKILL.md): verify static content publication, push source to GitHub and release to the intended Vercel project.

Each folder contains a `SKILL.md` with name and description metadata plus supporting references. In clients that discover repository skills from `.agents/skills`, invoke them with `$reference-faithful-ui` or `$astro-static-release`. Otherwise, ask the agent to read the linked `SKILL.md` explicitly. To reuse them in another repository, copy the complete skill folder into that repository's `.agents/skills/`. These files are repository-local skills, not globally installed ChatGPT plugins.
