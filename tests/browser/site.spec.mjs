import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures.mjs";

const publicPages = [
	"/",
	"/about/",
	"/projects/",
	"/journal/",
	"/companies/",
	"/ip/",
];
const contentPages = [
	"/projects/test-project/",
	"/projects/stress-project/",
	"/projects/empty-project/",
	"/journal/test-article/",
	"/journal/stress-article/",
	"/companies/test-company/",
	"/ip/test-ip/",
];

for (const width of [320, 375, 768, 1280, 1440]) {
	test(`navigation, layout, images and accessibility at ${width}px`, async ({
		page,
	}, testInfo) => {
		await page.setViewportSize({ width, height: 1000 });
		const errors = [];
		page.on("pageerror", (error) => errors.push(error.message));
		const paths =
			testInfo.project.name === "production"
				? [...publicPages, ...contentPages]
				: publicPages;
		for (const path of paths) {
			const response = await page.goto(path);
			expect(response.status()).toBe(200);
			await expect(page.locator("h1")).toHaveCount(1);
			await page.evaluate(() => document.fonts.ready);
			if (path === "/projects/test-project/") {
				await expect(
					page.getByRole("link", { name: /unbrokendocumentation/ }),
				).toBeVisible();
			}
			if (path === "/" && testInfo.project.name === "production") {
				const featured = page.locator(
					'#projects a.ref-project[href="/projects/test-project/"]',
				);
				await expect(featured).toHaveCount(1);
				await expect(featured.locator(".ref-project-frame")).toBeVisible();
				await expect(featured.locator(".ref-project-inner")).toBeVisible();
				await expect(featured.locator(".brand-art img")).toBeVisible();
				await expect(featured.locator(".ref-project-copy")).toBeVisible();
				await expect(featured.locator("h3")).toHaveCSS("white-space", "normal");
				await expect(featured.locator(".ref-project-inner")).toHaveCSS(
					"background-color",
					"rgb(36, 35, 33)",
				);
			}
			if (path === "/projects/stress-project/") {
				await expect(page.locator("h1")).toHaveText(/LongProjectHeading/);
				await expect(
					page.getByRole("link", { name: /UnbrokenResourceLabel/ }),
				).toBeVisible();
				await expect(page.locator("main img")).toHaveCount(0);
			}
			if (path === "/projects/empty-project/") {
				await expect(
					page.getByRole("heading", {
						name: /Project log|From the journal|Resources|Lessons & results|Related work/,
					}),
				).toHaveCount(0);
			}
			await expectNoPageOverflow(page, path);
			if (path === "/journal/stress-article/") {
				expect(
					await page
						.locator("pre")
						.evaluate((code) => code.scrollWidth > code.clientWidth),
				).toBe(true);
			}
			for (const image of await page.locator("img").all()) {
				await image.scrollIntoViewIfNeeded();
				await expect(image).toHaveJSProperty("complete", true);
				expect(await image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(
					0,
				);
			}
			if (
				path === "/" ||
				([375, 1440].includes(width) &&
					["/projects/test-project/", "/projects/empty-project/"].includes(
						path,
					))
			) {
				await page.screenshot({
					path: testInfo.outputPath(
						path === "/" ? "home.png" : `${path.split("/")[2]}.png`,
					),
					fullPage: true,
				});
			}
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa"])
				.analyze();
			expect(
				results.violations.map(({ id, nodes }) => ({
					id,
					nodes: nodes.map(({ target, failureSummary }) => ({
						target,
						failureSummary,
					})),
				})),
				path,
			).toEqual([]);
		}
		await page.goto("/");
		await page.keyboard.press("Tab");
		await expect(
			page.getByRole("link", { name: "Skip to content" }),
		).toBeFocused();
		await page
			.getByRole("navigation", { name: "Main navigation" })
			.getByRole("link", { name: "Contact", exact: true })
			.click();
		await expect(page).toHaveURL(/\/about\/#contact$/);
		await expect(
			page.getByRole("link", { name: "Find me on GitHub" }),
		).toHaveAttribute("href", "https://github.com/RikardEkstam");
		expect(errors).toEqual([]);
	});
}

async function expectNoPageOverflow(page, path) {
	const overflow = await page.evaluate(() => {
		const viewport = document.documentElement.clientWidth;
		const width = document.documentElement.scrollWidth;
		if (width <= viewport) return null;

		const elements = Array.from(document.querySelectorAll("body *"))
			.map((element) => {
				const { left, right, width } = element.getBoundingClientRect();
				return {
					tag: element.tagName,
					id: element.id,
					className: element.getAttribute("class"),
					left: Math.round(left),
					right: Math.round(right),
					width: Math.round(width),
				};
			})
			.filter(
				({ left, right, width }) =>
					width > 0 && (left < -1 || right > viewport + 1),
			)
			.slice(0, 15);
		return { viewport, width, elements };
	});
	expect(overflow, `Horizontal page overflow on ${path}`).toBeNull();
}

test("preview explains design examples and restores keyboard focus", async ({
	page,
}, testInfo) => {
	test.skip(testInfo.project.name !== "preview");
	await page.goto("/");
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
		"content",
		"noindex, nofollow",
	);
	await page
		.getByRole("link", { name: "Explore projects", exact: true })
		.click();
	await expect(page).toHaveURL(/#projects$/);
	const example = page.getByRole("button", { name: /Network Garden/ });
	await example.click();
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).not.toBeVisible();
	await expect(example).toBeFocused();
});

test("production links the project log and article and copies code", async ({
	page,
	context,
}, testInfo) => {
	test.skip(testInfo.project.name !== "production");
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/");
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
		"content",
		"index, follow",
	);
	await expect(page.getByText("Network Garden")).toHaveCount(0);
	await page.getByRole("link", { name: /Published test update/ }).click();
	await expect(page).toHaveURL(
		/\/projects\/test-project\/#update-test-update$/,
	);
	await expect(page.locator("#update-test-update")).toContainText(
		"Update body marker.",
	);
	await page.getByRole("link", { name: /Published test article/ }).click();
	const toc = page.getByRole("navigation", { name: "Table of contents" });
	await toc.getByRole("link", { name: "Working code" }).click();
	await expect(page).toHaveURL(/\/journal\/test-article\/#working-code$/);
	await expect(
		page.getByRole("heading", { name: "Working code" }),
	).toBeVisible();
	const copy = page.getByRole("button", { name: "Copy code" });
	await copy.click();
	await expect(copy).toHaveText("Copied");
	expect(
		(await page.evaluate(() => navigator.clipboard.readText())).trim(),
	).toBe("const answer = 42;");
	await page.getByRole("link", { name: /Explore the related project/ }).click();
	await expect(
		page.getByRole("heading", { name: "Published test project", level: 1 }),
	).toBeVisible();
});
