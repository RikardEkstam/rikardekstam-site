## Project: In Progress

### Source of truth

- Notion specification:
  <https://app.notion.com/p/416b58db744d81868feeedd8e1b4caae>
- Deployment: <https://rikardekstam-site.vercel.app/>

### Technology

- Astro
- TypeScript
- Markdown / MDX
- Static generation
- Existing test infrastructure

### Project constraints

- Preserve the approved visual identity.
- Public-facing content must be in English.
- Never assign brand colours to content categories.
- Preserve existing URLs where possible.
- Never expose draft content.
- Do not introduce a backend without approval.

### Verification

Run `npm run verify` and `npm run test:browser` with the Node version
in `.nvmrc`. Confirm that GitHub Actions `verify` passed for the current
PR head before asking for review or merging. Merge requires explicit approval.

Playwright checks 320, 375, 768, 1280 and 1440 px. For hub changes, cover
long headings and links, optional images, and populated and empty content.
Use the overflow diagnostics to fix the responsible element.

Inspect full-page mobile and desktop screenshots from the actual preview.
Compare the homepage with the approved reference and verify both direct
hub URLs and navigation from the homepage. Use `preview/hub-verification`
for protected illustrative previews. Never merge that branch. Check the
production PR diff for secrets, private data and preview-only content.

Record approved decisions in the Notion specification before implementation.
Update it with the verified commit, checks and preview evidence afterward.
