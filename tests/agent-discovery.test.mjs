import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { addPublishedContent, withSiteFixture } from "./site-fixture.mjs";

const structuredData = (html) =>
	JSON.parse(
		html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
	);

test("public HTML exposes canonical profile, project and company data, and article relationships", async () =>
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
		await put(
			"companies",
			"private-company.md",
			"---\ntitle: Private company example\ndescription: Draft only\nstatus: active\nkind: legal-entity\npersonalRole: Developer\ndraft: true\n---\nDo not export this draft.",
		);
		await put(
			"entries",
			"company-only.md",
			"---\ntype: article\ntitle: Company-only note\ndescription: About a company\ndate: 2026-01-03\ncompanies: [test-company]\ndraft: false\n---\nPublic fixture.",
		);
		await put(
			"entries",
			"private-company-note.md",
			"---\ntype: article\ntitle: Linked to a draft company\ndescription: Must not be exported\ndate: 2026-01-03\ncompanies: [private-company]\ndraft: false\n---\nPrivate fixture.",
		);
		await build({ VERCEL_ENV: "production" });
		const read = (file) => readFile(join(dist, file), "utf8");
		const profile = structuredData(await read("about/index.html"));
		const hub = await read("projects/test-project/index.html");
		const article = await read("journal/test-article/index.html");
		const escaped = await read("journal/escaped-metadata/index.html");
		const sitemap = await read("sitemap-0.xml");
		const company = await read("companies/test-company/index.html");
		const companyArticle = await read("journal/company-only/index.html");
		const companyId =
			"https://rikardekstam.com/companies/test-company/#organization";
		assert.deepEqual(structuredData(company), {
			"@context": "https://schema.org",
			"@type": "Organization",
			"@id": companyId,
			url: "https://rikardekstam.com/companies/test-company/",
			description: "A test company",
			name: "Published test company",
		});
		assert.deepEqual(structuredData(companyArticle).about, [
			{ "@id": companyId },
		]);
		assert.match(company, /name="robots" content="noindex, nofollow"/);
		await assert.rejects(read("companies/private-company/index.html"), {
			code: "ENOENT",
		});
		await assert.rejects(read("journal/private-company-note/index.html"), {
			code: "ENOENT",
		});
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
			{ "@id": companyId },
		]);
		assert.equal(structuredData(escaped).headline, "Literal </script> marker");
		assert.match(hub, /href="\/journal\/test-article\/"/);
		assert.match(article, /href="\/projects\/test-project\/"/);
		assert.match(article, /name="robots" content="noindex, nofollow"/);
		for (const source of [hub, article, sitemap, company, companyArticle])
			assert.doesNotMatch(source, /private-draft|private-company/);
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
