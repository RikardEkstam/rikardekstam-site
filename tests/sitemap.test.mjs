import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { withSiteFixture } from "./site-fixture.mjs";

const origin = "https://test.example";
const permanentPages = ["/", "/about/"];
const samples = [
	{
		collection: "projects",
		path: "/projects/example/",
		fields: "status: exploring",
	},
	{
		collection: "companies",
		path: "/companies/example/",
		fields: "status: planned\nkind: studio\npersonalRole: Developer",
	},
	{
		collection: "ip",
		path: "/ip/example/",
		fields: "status: concept\nkind: brand",
	},
	{
		collection: "entries",
		path: "/journal/example/",
		fields: "type: article\ndate: 2026-01-01",
	},
];
const locations = (xml) =>
	Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), ([, url]) => url);

test("sitemap omits empty collections and preserves their noindex pages", async () =>
	withSiteFixture(async ({ dist, put, build }) => {
		const read = (file) => readFile(join(dist, file), "utf8");
		const assertRoutes = async (detailPages) => {
			assert.deepEqual(locations(await read("sitemap-index.xml")), [
				`${origin}/sitemap-0.xml`,
			]);
			const urls = locations(await read("sitemap-0.xml"));
			assert.deepEqual(
				urls.sort(),
				[...permanentPages, ...detailPages].map((path) => origin + path).sort(),
			);
			for (const url of urls) {
				const path = new URL(url).pathname.slice(1);
				const html = await read(join(path, "index.html"));
				assert.ok(html.includes(`rel="canonical" href="${url}"`), url);
			}
		};

		await build();
		await assertRoutes([]);
		assert.doesNotMatch(await read("robots.txt"), /^Sitemap:/m);

		for (const empty of samples) {
			for (const { collection, fields } of samples) {
				const draft = collection === empty.collection;
				await put(
					collection,
					"example.md",
					`---\ntitle: Sitemap fixture\ndescription: Tests generated URLs\n${fields}\ndraft: ${draft}\n---\nSitemap fixture body.`,
				);
			}
			await build({ SITE_INDEXABLE: "true" });
			await assertRoutes(
				samples
					.filter((item) => item !== empty)
					.flatMap(({ path }) => [path, `/${path.split("/")[1]}/`]),
			);
			await assert.rejects(
				access(join(dist, empty.path.slice(1), "index.html")),
			);
			assert.match(
				await read(`${empty.path.split("/")[1]}/index.html`),
				/name="robots" content="noindex, nofollow"/,
			);
			assert.match(
				await read("robots.txt"),
				/^Sitemap: https:\/\/test\.example\/sitemap-index\.xml$/m,
			);
		}
	}));
