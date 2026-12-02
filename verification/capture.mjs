import { mkdir, writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";

const base = "http://127.0.0.1:4321";
const output = "verification-output";
const paths = [
  "/",
  "/projects/",
  "/projects/demo-personal-website/",
  "/projects/demo-homelab/",
  "/projects/demo-content-creator/",
  "/projects/demo-story-prototype/",
  "/companies/",
  "/companies/demo-holding/",
  "/companies/demo-technology/",
  "/companies/demo-supply/",
  "/ip/",
  "/ip/demo-space-universe/",
  "/ip/demo-nordic-brand/",
  "/ip/demo-game-world/",
  "/journal/",
  "/journal/demo-site-article/",
  "/journal/demo-network-article/",
  "/updates/demo-studio-note/",
  "/updates/demo-global-note/",
];
const widths = [375, 768, 1280, 1440];
const report = { pages: [], links: [], errors: [] };
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    for (const path of paths) {
      const result = { width, path };
      try {
        const response = await page.goto(base + path, { waitUntil: "networkidle" });
        result.status = response?.status();
        await page.evaluate(() => document.fonts.ready);
        result.noindex = (await page.locator('meta[name="robots"]').getAttribute("content")) === "noindex, nofollow";
        result.headingCount = await page.locator("h1").count();
        result.overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        result.draftLeak = /VERIFICATION PRIVATE|demo-unpublished/.test(await page.content());
        result.brokenImages = [];
        for (const img of await page.locator("img").all()) {
          await img.scrollIntoViewIfNeeded();
          await img.evaluate((el) => el.decode()).catch(() => {});
          if (!(await img.evaluate((el) => el.complete && el.naturalWidth > 0 && Boolean(el.alt)))) {
            result.brokenImages.push(await img.getAttribute("src"));
          }
        }
        if (width === 375 || width === 1440) {
          const slug = path === "/" ? "home" : path.replace(/^\/|\/$/g, "").replaceAll("/", "--");
          await page.screenshot({ path: `${output}/${width}--${slug}.png`, fullPage: true, animations: "disabled" });
        }
        const accessibility = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        result.accessibility = accessibility.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }));
        if (result.status !== 200 || !result.noindex || result.headingCount !== 1 || result.overflow || result.draftLeak || result.brokenImages.length || result.accessibility.length) {
          report.errors.push({ width, path, reason: "Page checks failed" });
        }
      } catch (e) {
        result.error = String(e);
        report.errors.push({ width, path, reason: String(e) });
      }
      report.pages.push(result);
    }
    if (pageErrors.length) report.errors.push({ width, pageErrors });
    await context.close();
  }
  const page = await browser.newPage();
  for (const [path, selector, expected] of [
    ["/", 'a[href="/projects/demo-personal-website/#update-demo-site-progress"]', 1],
    ["/projects/demo-personal-website/", '#update-demo-site-progress', 1],
    ["/companies/demo-technology/", '#update-demo-site-progress', 1],
    ["/ip/demo-space-universe/", '#update-demo-story-note', 1],
    ["/companies/demo-holding/", '#update-demo-site-progress', 0],
    ["/", 'a.ref-project[href="/projects/demo-homelab/"]', 1],
    ["/projects/demo-homelab/", '#journal a[href="https://www.youtube.com/watch?v=AAAAAAAAAAA"]', 1],
    ["/projects/demo-homelab/", '#featured-content .hub-feature-card', 3],
    ["/projects/demo-homelab/", '#episodes li', 2],
    ["/projects/demo-homelab/", '#progress .hub-progress li', 4],
    ["/projects/demo-homelab/", '#update-demo-network-update', 1],
    ["/projects/demo-content-creator/", 'a[href="https://www.youtube.com/shorts/BBBBBBBBBBB"]', 1],
  ]) {
    await page.goto(base + path);
    const count = await page.locator(selector).count();
    report.links.push({ path, selector, count, expected });
    if (count !== expected) report.errors.push({ path, selector, count, expected });
  }
  for (const path of ["/projects/demo-unpublished-project/", "/updates/demo-unpublished-entry/"]) {
    const response = await page.goto(base + path);
    if (response?.status() !== 404) report.errors.push({ path, status: response?.status() });
  }
  await page.close();
} finally {
  await browser.close();
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2));
}
console.log(JSON.stringify({ checkedPages: report.pages.length, linkChecks: report.links.length, errors: report.errors }, null, 2));
if (report.errors.length) process.exitCode = 1;
