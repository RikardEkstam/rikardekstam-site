import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { addPublishedContent, withSiteFixture } from "./site-fixture.mjs";

const structuredData = (html) =>
	JSON.parse(
		html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
	);

test("public HTML exposes canonical profile, project status, and article relationships", async () =>
	withSiteFixture(async ({ dist, put, build }) => {
		await addPublishedContent(put);
		await put(
			"projects",
			"private-draft.md",
			"---\ntitle: Private example\ndescription: Draft only\nstatus: paused\ndraft: true\n---\nDo not export this draft.",
		);
		await put(
			"entries",
			"escaped-metadata.md",
			"---\ntitle: 'Literal </script> marker'\ndescription: Metadata serialization example\ntype: article\ndate: 2026-01-02\ndraft: false\n---\nExample article.",
		);
		await build({ VERCEL_ENV: "production" });
		const read = (file) => readFile(join(dist, file), "utf8");
		const profile = structuredData(await read("about/index.html"));
		const hub = await read("projects/test-project/index.html");
		const article = await read("journal/test-article/index.html");
		const escaped = await read("journal/escaped-metadata/index.html");
		const sitemap = await read("sitemap-0.xml");
		assert.equal(
			profile.mainEntity["@id"],
			"https://rikardekstam.com/about/#person",
		);
		assert.equal(structuredData(hub).creativeWorkStatus, "In progress");
		assert.equal(
			structuredData(article).author["@id"],
			profile.mainEntity["@id"],
		);
		assert.deepEqual(structuredData(article).about, [
			{
				"@id": "https://rikardekstam.com/projects/test-project/#project",
			},
		]);
		assert.equal(structuredData(escaped).headline, "Literal </script> marker");
		assert.match(hub, /href="\/journal\/test-article\/"/);
		assert.match(article, /href="\/projects\/test-project\/"/);
		assert.match(article, /name="robots" content="noindex, nofollow"/);
		for (const source of [hub, article, sitemap])
			assert.doesNotMatch(source, /private-draft/);
		assert.match(
			sitemap,
			/<loc>https:\/\/rikardekstam.com\/projects\/test-project\/<\/loc>/,
		);
		assert.doesNotMatch(await read("robots.txt"), /^Sitemap:/m);

		await build({ VERCEL_ENV: "preview", SITE_INDEXABLE: "true" });
		assert.match(
			await read("about/index.html"),
			/name="robots" content="noindex, nofollow"/,
		);
		assert.doesNotMatch(await read("robots.txt"), /^Sitemap:/m);
	}));
