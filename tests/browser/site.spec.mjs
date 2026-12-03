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

test("accent fills stay readable and the signature keeps its fixed colours", async ({
	page,
}) => {
	await page.goto("/");
	const accents = [
		["green", [103, 172, 48], [126, 184, 79], [93, 155, 43]],
		["blue", [20, 138, 209], [55, 156, 216], [18, 124, 188]],
		["purple", [149, 82, 178], [165, 108, 190], [134, 74, 160]],
		["red", [237, 78, 67], [240, 105, 95], [213, 70, 60]],
		["orange", [255, 149, 31], [255, 165, 65], [230, 134, 28]],
	];
	const action = page.locator(".ref-button-primary");
	await expect(action).toHaveCSS("background-color", "rgb(255, 149, 31)");
	for (const [theme, base, light, hover] of accents) {
		await page
			.getByRole("group", { name: "Site accent colour" })
			.getByRole("button", { name: new RegExp(`^${theme}`, "i") })
			.click();
		await page.mouse.move(0, 0);
		await expect(action).toHaveCSS(
			"background-color",
			`rgb(${base.join(", ")})`,
		);
		await expect(page.locator(".ref-tagline")).toHaveCSS(
			"background-color",
			`rgb(${base.join(", ")})`,
		);
		const stripes = await page
			.locator(".site-header .stripes i")
			.evaluateAll((elements) =>
				elements.map((el) => getComputedStyle(el).backgroundColor),
			);
		expect(stripes).toEqual(accents.map(([, rgb]) => `rgb(${rgb.join(", ")})`));
		const colours = await action.evaluate((el) => {
			const canvas = document.createElement("canvas");
			const ctx = canvas.getContext("2d", { willReadFrequently: true });
			const rgb = (colour) => {
				ctx.fillStyle = colour;
				ctx.fillRect(0, 0, 1, 1);
				return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
			};
			const style = getComputedStyle(el);
			return {
				text: rgb(style.color),
				light: rgb(style.getPropertyValue("--accent-light")),
				gradient: style.backgroundImage,
			};
		});
		const text = theme === "purple" ? [255, 255, 255] : [0, 0, 0];
		expect(colours.text).toEqual(text);
		expect(colours.light).toEqual(light);
		expect(colours.gradient).toMatch(/linear-gradient\(110deg/);
		expect(colours.gradient).toContain("35%");
		expect(colours.gradient).toContain("0.06");
		expect(contrast(text, base)).toBeGreaterThanOrEqual(4.5);
		expect(contrast([0, 0, 0], colours.light)).toBeGreaterThanOrEqual(4.5);
		expect(
			contrast(
				text,
				base.map((value) => value * 0.94),
			),
		).toBeGreaterThanOrEqual(4.5);
		expect(contrast(text, hover)).toBeGreaterThanOrEqual(4.5);
		await action.hover();
		await expect(action).toHaveCSS("background-image", "none");
		await expect
			.poll(() =>
				action.evaluate((el) => {
					const canvas = document.createElement("canvas");
					const ctx = canvas.getContext("2d");
					ctx.fillStyle = getComputedStyle(el).backgroundColor;
					ctx.fillRect(0, 0, 1, 1);
					return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
				}),
			)
			.toEqual(hover);
	}
});

function contrast(first, second) {
	const luminance = (rgb) =>
		rgb.reduce((sum, channel, index) => {
			const value = channel / 255;
			const linear =
				value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
			return sum + linear * [0.2126, 0.7152, 0.0722][index];
		}, 0);
	const a = luminance(first) + 0.05;
	const b = luminance(second) + 0.05;
	return Math.max(a, b) / Math.min(a, b);
}

test("keyboard focus survives the shaped homepage cards", async ({ page }) => {
	await page.goto("/");
	const focused = new Set();
	const targets = [".ref-project", ".ref-update", ".ref-company"];
	for (let tab = 0; tab < 50 && focused.size < targets.length; tab++) {
		await page.keyboard.press("Tab");
		const mark = await page.evaluate((selectors) => {
			const el = document.activeElement;
			const target = selectors.find((selector) => el.matches(selector));
			if (!target || !el.matches(":focus-visible")) return null;
			if (target === ".ref-project") {
				const style = getComputedStyle(el);
				return { target, indicator: style.outline, background: "cream" };
			}
			const style =
				target === ".ref-update"
					? getComputedStyle(el, "::before")
					: getComputedStyle(el.querySelector(".ref-company-inner"));
			return {
				target,
				indicator: style.boxShadow,
				background: style.backgroundColor,
			};
		}, targets);
		if (!mark) continue;
		expect(mark.indicator).toContain("rgb(101, 101, 94)");
		expect(mark.indicator).toContain("3px");
		focused.add(mark.target);
	}
	expect([...focused].sort()).toEqual(targets.sort());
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

for (const width of [375, 1440]) {
	test(`design contracts: featured card fallback and project layout at ${width}px`, async ({
		page,
	}, testInfo) => {
		test.skip(
			testInfo.project.name !== "production",
			"Needs isolated published fixtures.",
		);
		await page.setViewportSize({ width, height: 1000 });
		await page.goto("/");
		await page.evaluate(() => document.fonts.ready);

		const fallback = page.locator(
			'#projects a[href="/projects/no-cover-project/"]',
		);
		const title = fallback.getByRole("heading", {
			name: "A deliberately long featured project title without a cover image",
		});
		await expect(title).toBeVisible();
		await expect(title).toHaveCSS("white-space", "normal");
		await expect(fallback.locator(".ref-project-frame")).toBeVisible();
		await expect(fallback.locator(".art-notebook")).toBeVisible();
		await expect(fallback.locator("img")).toHaveCount(0);
		// The approved heading is slanted; measure its text box before transforms.
		expect(
			await title.evaluate(
				(element) => element.scrollWidth - element.clientWidth,
			),
		).toBeLessThanOrEqual(1);
		await expectNoPageOverflow(page, "/");
		await checkDesignImage(page, testInfo, `design-review-home-${width}.png`);
		await fallback.focus();
		await expect(fallback).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/projects\/no-cover-project\/$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			"A deliberately long featured project title without a cover image",
		);

		const equalCards = page.locator("#featured-content .hub-feature-card");
		await expect(equalCards.getByRole("heading")).toHaveText([
			"Fixture update",
			"Fixture article",
			"Fixture guide",
		]);
		const [firstEqual, secondEqual, thirdEqual] = await Promise.all(
			(await equalCards.all()).map((card) => card.boundingBox()),
		);
		for (const [previous, next] of [
			[firstEqual, secondEqual],
			[secondEqual, thirdEqual],
		]) {
			expect(Math.abs(previous.width - next.width)).toBeLessThan(1);
			if (width === 1440) {
				expect(Math.abs(previous.y - next.y)).toBeLessThan(1);
				expect(previous.x + previous.width).toBeLessThanOrEqual(next.x + 1);
			} else {
				expect(Math.abs(previous.x - next.x)).toBeLessThan(1);
				expect(previous.y + previous.height).toBeLessThanOrEqual(next.y + 1);
			}
		}
		await expectNoPageOverflow(page, "/projects/no-cover-project/");
		await checkDesignImage(page, testInfo, `design-review-equal-${width}.png`);

		await page.goto("/projects/layout-project/");
		await page.evaluate(() => document.fonts.ready);
		const ids = await page
			.locator(".hub-sections section[id]")
			.evaluateAll((sections) => sections.map((section) => section.id));
		expect(ids).toEqual([
			"overview",
			"featured-content",
			"episodes",
			"journal",
			"progress",
			"resources",
			"lessons",
			"related",
		]);
		const navTargets = await page
			.getByRole("navigation", { name: "Project navigation" })
			.getByRole("link")
			.evaluateAll((links) => links.map((link) => link.hash.slice(1)));
		expect(navTargets).toEqual([
			"overview",
			"episodes",
			"journal",
			"resources",
			"progress",
		]);
		expect(navTargets.every((target) => ids.includes(target))).toBe(true);
		const journal = page.locator("#journal");
		const progress = page.locator("#progress");
		expect((await journal.boundingBox()).y).toBeLessThan(
			(await progress.boundingBox()).y,
		);

		const featured = page.locator("#featured-content .hub-feature-card");
		await expect(featured.getByRole("heading")).toHaveText([
			"Fixture introduction",
			"Fixture update",
			"Fixture article",
		]);
		const cards = await Promise.all(
			(await featured.all()).map((card) => card.boundingBox()),
		);
		const [lead, second, third] = cards;
		if (width === 1440) {
			expect(lead.width).toBeGreaterThan(second.width);
			expect(lead.x + lead.width).toBeLessThanOrEqual(second.x);
			expect(Math.abs(second.x - third.x)).toBeLessThan(1);
			expect(third.y).toBeGreaterThan(second.y);
		} else {
			expect(Math.abs(lead.x - second.x)).toBeLessThan(1);
			expect(second.y).toBeGreaterThanOrEqual(lead.y + lead.height);
			expect(third.y).toBeGreaterThanOrEqual(second.y + second.height);
		}
		await expectNoPageOverflow(page, "/projects/layout-project/");
		await checkDesignImage(
			page,
			testInfo,
			`design-review-project-${width}.png`,
		);
	});
}

async function checkDesignImage(page, testInfo, name) {
	await page.evaluate(() => document.fonts.ready);
	// Full-page Chromium captures need all fixture images, including lazy ones.
	await page.locator("img").evaluateAll(async (images) => {
		await Promise.all(
			images.map((image) => {
				image.loading = "eager";
				return image.decode();
			}),
		);
	});
	const options = {
		fullPage: true,
		animations: "disabled",
		caret: "hide",
		scale: "css",
	};
	if (process.env.DESIGN_BASELINE_DIR) {
		await expect(page).toHaveScreenshot(name, { ...options, maxDiffPixels: 0 });
	} else {
		await page.screenshot({ ...options, path: testInfo.outputPath(name) });
	}
}

test("the accent follows the tab, not a fresh page session", async ({
	page,
	context,
}) => {
	await page.goto("/");
	const selector = page.getByRole("group", { name: "Site accent colour" });
	const orange = selector.getByRole("button", { name: "Orange (default)" });
	const blue = selector.getByRole("button", { name: "Blue" });
	const purple = selector.getByRole("button", { name: "Purple" });
	await expect(orange).toHaveAttribute("aria-pressed", "true");
	await blue.focus();
	await page.keyboard.press("Space");
	await expect(blue).toHaveAttribute("aria-pressed", "true");
	await expect(orange).toHaveAttribute("aria-pressed", "false");
	await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");

	await page
		.getByRole("navigation", { name: "Main navigation" })
		.getByRole("link", { name: "About" })
		.click();
	await expect(page).toHaveURL(/\/about\/$/);
	await expect(blue).toHaveAttribute("aria-pressed", "true");
	await page.reload();
	await expect(blue).toHaveAttribute("aria-pressed", "true");

	const freshTab = await context.newPage();
	await freshTab.goto(page.url());
	await expect(
		freshTab.getByRole("button", { name: "Orange (default)" }),
	).toHaveAttribute("aria-pressed", "true");
	await freshTab.close();

	await purple.click();
	await page.goBack();
	await expect(purple).toHaveAttribute("aria-pressed", "true");
	await orange.click();
	await page.reload();
	await expect(orange).toHaveAttribute("aria-pressed", "true");
	expect(
		await page.evaluate(() => ({
			local: localStorage.getItem("in-progress-accent"),
			session: sessionStorage.getItem("in-progress-accent"),
		})),
	).toEqual({ local: null, session: null });
});

test("invalid or unavailable session storage does not break the accent switch", async ({
	page,
}) => {
	await page.addInitScript(() => {
		const originalGetItem = Storage.prototype.getItem;
		Storage.prototype.getItem = function (key) {
			if (key === "in-progress-accent") return "invalid";
			return originalGetItem.call(this, key);
		};
		Storage.prototype.setItem = () => {
			throw new Error("storage unavailable");
		};
	});
	await page.goto("/");
	await expect(
		page.getByRole("button", { name: "Orange (default)" }),
	).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("button", { name: "Purple" }).click();
	await expect(page.locator("html")).toHaveAttribute("data-accent", "purple");
});
