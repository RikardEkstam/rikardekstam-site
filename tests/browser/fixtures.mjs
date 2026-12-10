import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { test as base } from "@playwright/test";
import { addPublishedContent, withSiteFixture } from "../site-fixture.mjs";

// A short-lived static test fixture. It serves the exact build output and is
// closed with the test worker; it is not the user-facing development preview.
export const test = base.extend({
	fixtureURL: [
		// biome-ignore lint/correctness/noEmptyPattern: Playwright requires fixture argument destructuring.
		async ({}, use, workerInfo) => {
			if (process.env.PREVIEW_URL) return use(process.env.PREVIEW_URL);
			await withSiteFixture(async ({ dist, put, build }) => {
				const production = workerInfo.project.name === "production";
				if (production) {
					await addPublishedContent(put);
					const longLabel = "UnbrokenResourceLabel".repeat(12);
					await put(
						"projects",
						"stress-project.md",
						`---\ntitle: ${"LongProjectHeading".repeat(12)}\ndescription: A project with no cover.\nstatus: building\ndraft: false\nresources: [{label: ${longLabel}, url: https://example.com/${longLabel}}]\n---\n`,
					);
					await put(
						"projects",
						"empty-project.md",
						"---\ntitle: Empty test project\ndescription: A project without optional content.\nstatus: building\ndraft: false\n---\n",
					);
					await put(
						"entries",
						"stress-article.md",
						`---\ntype: article\ntitle: Long code sample\ndescription: A wide code sample in a narrow article.\ndate: 2026-01-02\ndraft: false\n---\n\n## Example\n\n\`\`\`js\nconst value = "${"wide".repeat(60)}";\n\`\`\`\n`,
					);
					await addDesignContractContent(put);
				}
				await build({ SITE_INDEXABLE: String(production) });
				await serve(dist, use);
			});
		},
		{ scope: "worker", timeout: 60000 },
	],
	baseURL: async ({ fixtureURL }, use) => use(fixtureURL),
});

// Test the real visitor journeys rather than the synthetic layout fixtures.
// The production content rules still filter drafts; the isolated build stays noindex.
export const publicSiteTest = base.extend({
	publicSiteURL: [
		// biome-ignore lint/correctness/noEmptyPattern: Playwright requires fixture argument destructuring.
		async ({}, use) => {
			await withSiteFixture(
				async ({ dist, build }) => {
					await build({ DESIGN_PREVIEW: "false" });
					await serve(dist, use);
				},
				{ includeProjectContent: true },
			);
		},
		{ scope: "worker", timeout: 60000 },
	],
	baseURL: async ({ publicSiteURL }, use) => use(publicSiteURL),
});

// These pages exist only in the temporary production-mode test build.
async function addDesignContractContent(put) {
	await put(
		"projects",
		"layout-project.md",
		`---
title: Layout contract project
description: Synthetic reference for section order and featured content.
status: building
draft: false
image: /images/workspace.jpg
imageAlt: Laptop and plants
introVideo: layout-video
featuredEntries: [layout-note, layout-video, layout-article]
episodes: [layout-video]
progress: [{title: First milestone, status: current}]
resources: [{label: Example resource, url: https://example.com/resource}]
lessons: [Keep optional sections optional.]
companyRelations: [{company: test-company, role: developed-by}]
---
A populated project layout fixture.`,
	);
	await put(
		"projects",
		"no-cover-project.md",
		"---\ntitle: A deliberately long featured project title without a cover image\ndescription: Synthetic reference for the artwork fallback.\nstatus: building\ndraft: false\nfeatured: true\nfeaturedEntries: [layout-note, layout-article, layout-guide]\n---\nA featured project without a cover.",
	);
	for (const [id, type, title] of [
		["layout-video", "video", "Fixture introduction"],
		["layout-note", "post", "Fixture update"],
		["layout-article", "article", "Fixture article"],
		["layout-guide", "article", "Fixture guide"],
	]) {
		const source = [
			"---",
			`type: ${type}`,
			`title: ${title}`,
			"description: Synthetic featured entry.",
			// Keep these older than the existing homepage activity fixtures.
			"date: 2025-12-01",
			"draft: false",
			id === "layout-video"
				? "projects: [layout-project]"
				: "projects: [layout-project, no-cover-project]",
		];
		if (type === "video")
			source.push("externalUrl: https://www.youtube.com/watch?v=abcdefghijk");
		source.push("---", "Visual contract fixture.");
		await put("entries", `${id}.md`, source.join("\n"));
	}
}

async function serve(root, use) {
	const mime = {
		".html": "text/html",
		".css": "text/css",
		".js": "text/javascript",
		".woff2": "font/woff2",
		".woff": "font/woff",
		".png": "image/png",
		".jpg": "image/jpeg",
		".webp": "image/webp",
		".svg": "image/svg+xml",
		".xml": "application/xml",
		".txt": "text/plain",
	};
	const server = createServer(async (request, response) => {
		try {
			const pathname = decodeURIComponent(
				new URL(request.url, "http://localhost").pathname,
			);
			let path = resolve(root, `.${pathname}`);
			if (path !== root && !path.startsWith(root + sep)) {
				response.writeHead(403).end();
				return;
			}
			if ((await stat(path)).isDirectory()) path = resolve(path, "index.html");
			const body = await readFile(path);
			response
				.writeHead(200, {
					"Content-Type": mime[extname(path)] || "application/octet-stream",
				})
				.end(body);
		} catch {
			response
				.writeHead(404, { "Content-Type": "text/html" })
				.end(await readFile(resolve(root, "404.html")));
		}
	});
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	try {
		await use(`http://127.0.0.1:${server.address().port}`);
	} finally {
		await new Promise((resolve) => server.close(resolve));
	}
}

export { expect } from "@playwright/test";
