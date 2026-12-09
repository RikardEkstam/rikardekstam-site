# Accessibility checks for In Progress

Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) for the public site. Keep the approved visual identity; change a colour pair or interaction where the measured contrast or observed behaviour calls for it. Never rely on colour, hover or motion alone to convey an essential meaning or action.

## Existing Verify workflow

`npm run test:browser -- visitor-journeys.spec.mjs --project=production` builds an isolated, noindex copy with the real published site content. It checks keyboard navigation at 375 and 1440 CSS pixels, touch at 375 pixels, and axe rules for the home, project index, project hub, journal article and contact pages. Both contact link destinations are checked by address; the test does not depend on the linked sites being up. Keep these tests in the existing Verify workflow. An automated pass is not proof of WCAG conformance.

## Manual checks for affected journeys

1. **Find a project.** Start on the home page at a narrow viewport. Open Projects, then Homelab. With the keyboard only, start with the skip link, then check visible, unobscured focus and a logical Tab and Shift+Tab order.
2. **Read an article.** Open the network-boundaries article from Homelab. With a screen reader, find Main, the article heading and the table of contents by landmark or heading. Use a contents link and continue reading at the target. At a narrow width, confirm the article remains readable and any wide content can scroll without widening the full page.
3. **Find the right contact.** From Home → Contact distinguish development work from company building. With a screen reader, each heading and link should make sense out of context. Check visible focus on both contact options before following them. If a destination is offline, report it separately from the In Progress link.

Record the preview and exact version, browser, viewport, assistive technology and outcome. Check reduced motion and zoom on the affected view. Record any untested combination as untested, not as passing.
