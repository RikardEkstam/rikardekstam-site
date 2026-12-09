import AxeBuilder from "@axe-core/playwright";
import { expect, publicSiteTest as test } from "./fixtures.mjs";

const articleTitle =
	"I Tested the Network Boundaries Before Adding More Services";
const articleURL = /\/journal\/network-cleanup-before-self-hosting\/$/;
const contactURL = /\/about\/#contact$/;
const contactPaths = [
	{
		heading: "Frontend & product work",
		name: "Visit Tricera Operations",
		href: "https://triceraops.com/",
	},
	{
		heading: "Company building & partnerships",
		name: "Visit Holon Holding",
		href: "https://holonholding.se/",
	},
];

test.skip(
	() => test.info().project.name !== "production",
	"Published site journeys",
);

for (const width of [375, 1440]) {
	test.describe(`${width}px keyboard`, () => {
		test.use({ viewport: { width, height: 900 }, reducedMotion: "reduce" });

		test("find a published project, read its article and locate both contact paths", async ({
			page,
		}) => {
			test.slow();
			await page.goto("/");
			const skip = page.getByRole("link", { name: "Skip to content" });
			await page.keyboard.press("Tab");
			await expect(skip).toBeFocused();
			await page.keyboard.press("Enter");
			await expect(page).toHaveURL(/\/#main$/);
			await checkAccessibility(page);

			const explore = page.getByRole("link", {
				name: "Explore projects",
				exact: true,
			});
			await page.keyboard.press("Tab");
			await expect(explore).toBeFocused();
			await page.keyboard.press("Enter");
			await expect(page).toHaveURL(/\/projects\/$/);
			await checkAccessibility(page);

			await followWithKeyboard(
				page,
				page.getByRole("link", { name: /Homelab/ }),
			);
			await expect(
				page.getByRole("heading", { level: 1, name: "Homelab" }),
			).toBeVisible();
			await checkAccessibility(page);

			await followWithKeyboard(
				page,
				page.getByRole("link", { name: articleTitle, exact: true }),
			);
			await expect(page).toHaveURL(articleURL);
			await expect(
				page.getByRole("heading", { level: 1, name: articleTitle }),
			).toBeVisible();
			const toc = page.getByRole("navigation", { name: "Table of contents" });
			await followWithKeyboard(
				page,
				toc.getByRole("link", { name: "The feature I chose to remove" }),
			);
			await expect(page).toHaveURL(/#the-feature-i-chose-to-remove$/);
			await expect(
				page.getByRole("heading", { name: "The feature I chose to remove" }),
			).toBeInViewport();
			await checkAccessibility(page);

			await page.goto("/");
			const nav = page.getByRole("navigation", { name: "Main navigation" });
			await followWithKeyboard(
				page,
				nav.getByRole("link", { name: "Contact", exact: true }),
			);
			await expect(page).toHaveURL(contactURL);
			const contact = page.getByRole("region", {
				name: /build something together/i,
			});
			for (const path of contactPaths) {
				await expect(
					contact.getByRole("heading", { name: path.heading }),
				).toBeVisible();
				const link = contact.getByRole("link", { name: path.name });
				await expect(link).toHaveAttribute("href", path.href);
				// Check keyboard access and the exact destination. CI never needs to visit it.
				await tabTo(page, link);
			}
			await checkAccessibility(page);
		});
	});
}

test.describe("375px touch", () => {
	test.use({
		viewport: { width: 375, height: 900 },
		isMobile: true,
		hasTouch: true,
		reducedMotion: "reduce",
	});

	test("open the real project, its article and the contact choices without hover", async ({
		page,
	}) => {
		await page.goto("/");
		await page
			.getByRole("link", { name: "Explore projects", exact: true })
			.tap();
		await page.getByRole("link", { name: /Homelab/ }).tap();
		await page.getByRole("link", { name: articleTitle, exact: true }).tap();
		await expect(page).toHaveURL(articleURL);
		await expect(page.getByRole("main").getByRole("article")).toContainText(
			"Test the failure cases from an actual client",
		);
		await page.goto("/");
		await page
			.getByRole("link", { name: "Build something together", exact: true })
			.tap();
		await expect(page).toHaveURL(contactURL);
		for (const { name, href } of contactPaths) {
			await expect(page.getByRole("link", { name })).toHaveAttribute(
				"href",
				href,
			);
		}
	});
});

async function tabTo(page, link) {
	await expect(link).toBeVisible();
	for (let remaining = 60; remaining > 0; remaining--) {
		await page.keyboard.press("Tab");
		if (await link.evaluate((element) => element.matches(":focus-visible"))) {
			await expect(link).toBeInViewport();
			return;
		}
	}
	throw new Error(`Not reachable by Tab: ${await link.innerText()}`);
}

async function followWithKeyboard(page, link) {
	await tabTo(page, link);
	await page.keyboard.press("Enter");
}

async function checkAccessibility(page) {
	await page.evaluate(() => document.fonts.ready);
	const { violations } = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
		.analyze();
	expect(
		violations.map(({ id, nodes }) => ({
			id,
			targets: nodes.map(({ target }) => target),
		})),
		new URL(page.url()).pathname,
	).toEqual([]);
}
