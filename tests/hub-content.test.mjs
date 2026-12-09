import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { addPublishedContent, withSiteFixture } from "./site-fixture.mjs";

function sectionLinks(html, id) {
	const section = html.match(
		new RegExp(`<section id="${id}"[^>]*>(.*?)</section>`, "s"),
	)?.[1];
	assert.ok(section, `Missing ${id} section`);
	return [...section.matchAll(/<a\b[^>]* href="([^"]+)"/g)].map(
		([, href]) => href,
	);
}

// Full Astro integration: deliberately isolated fixtures, never publish real data.
test("all entry types and mixed draft relations render safely across hub views", async () =>
	withSiteFixture(async ({ dist, put, build }) => {
		await addPublishedContent(put);
		await put(
			"companies",
			"parent-company.md",
			"---\ntitle: Parent fixture\ndescription: A relation with no role field\nstatus: active\nkind: legal-entity\npersonalRole: Developer\ndraft: false\n---\n",
		);
		await put(
			"companies",
			"test-company.md",
			"---\ntitle: Published test company\ndescription: A test company\nstatus: active\nkind: legal-entity\npersonalRole: Developer\nparentCompany: parent-company\nofficialUrl: https://example.com/company\nfeaturedEntries: [test-video, draft-video, test-short]\nmilestones: [{title: First milestone, date: 2026-01-03}]\ndraft: false\n---\nCompany fixture.",
		);
		await put(
			"companies",
			"empty-company.md",
			"---\ntitle: Empty company\ndescription: No optional content\nstatus: active\nkind: legal-entity\npersonalRole: Developer\ndraft: false\n---\n",
		);
		await put(
			"ip",
			"test-ip.md",
			"---\ntitle: Published test IP\ndescription: A test IP\nstatus: development\nkind: brand\nconcept: Concept marker\ncompanyRelations: [{company: test-company, role: partner}, {company: test-company, role: published-by}]\nworks: [{label: First work, url: https://example.com/work}]\nfeaturedEntries: [test-short, test-video]\nofficialUrl: https://example.com/ip\ndraft: false\n---\nIP fixture.",
		);
		await put(
			"ip",
			"empty-ip.md",
			"---\ntitle: Empty IP\ndescription: No optional content\nstatus: concept\nkind: brand\ndraft: false\n---\n",
		);
		await put(
			"companies",
			"secret-company.md",
			"---\ntitle: Secret company marker\ndescription: Hidden\nstatus: active\nkind: legal-entity\npersonalRole: Developer\ndraft: true\n---\nPrivate fixture.",
		);
		await put(
			"entries",
			"test-video.md",
			"---\ntitle: Test long video\ndescription: Video fixture\ntype: video\ndate: 2026-01-05\ndraft: false\nexternalUrl: https://www.youtube.com/watch?v=AAAAAAAAAAA\nprojects: [test-project]\ncompanies: [test-company]\n---\n",
		);
		await put(
			"entries",
			"test-short.md",
			"---\ntitle: Test short video\ndescription: Short fixture\ntype: short\ndate: 2026-01-06\ndraft: false\nexternalUrl: https://www.youtube.com/shorts/BBBBBBBBBBB\nip: [test-ip]\n---\n",
		);
		await put(
			"entries",
			"standalone-post.md",
			"---\ntitle: Standalone test post\ndescription: Post fixture\ntype: post\ndate: 2026-01-07\ndraft: false\ncompanies: [test-company]\n---\nStandalone body.",
		);
		await put(
			"entries",
			"secret-mixed.md",
			"---\ntitle: Secret mixed marker\ndescription: Hidden\ntype: post\ndate: 2026-01-08\ndraft: false\nprojects: [test-project]\ncompanies: [secret-company]\n---\nPrivate fixture.",
		);
		await put(
			"entries",
			"draft-video.md",
			"---\ntitle: Secret video draft marker\ndescription: Draft without URL\ntype: video\ndate: 2026-01-09\ndraft: true\n---\nUnfinished.",
		);
		await build();
		const read = (path) => readFile(join(dist, path), "utf8");
		const home = await read("index.html");
		const company = await read("companies/test-company/index.html");
		const emptyCompany = await read("companies/empty-company/index.html");
		const ip = await read("ip/test-ip/index.html");
		const emptyIp = await read("ip/empty-ip/index.html");
		const project = await read("projects/test-project/index.html");
		const post = await read("updates/standalone-post/index.html");
		const feed = await read("rss.xml");
		const journal = await read("journal/index.html");
		const sitemap = await read("sitemap-0.xml");
		assert.match(home, /Test long video/);
		assert.match(home, /Test short video/);
		assert.match(home, /Standalone test post/);
		assert.match(post, /Standalone body/);
		assert.match(
			feed,
			/<link>https:\/\/www\.youtube\.com\/watch\?v=AAAAAAAAAAA<\/link>/,
		);
		assert.match(
			feed,
			/<link>https:\/\/www\.youtube\.com\/shorts\/BBBBBBBBBBB<\/link>/,
		);
		assert.match(
			feed,
			/<link>https:\/\/test\.example\/updates\/standalone-post\/<\/link>/,
		);
		assert.equal((feed.match(/<item>/g) || []).length, 5);
		assert.equal((company.match(/id="update-test-video"/g) || []).length, 1);
		assert.match(company, /My Role &amp; Focus/);
		assert.match(company, /id="featured-content"/);
		assert.deepEqual(sectionLinks(company, "featured-content"), [
			"https://www.youtube.com/watch?v=AAAAAAAAAAA",
		]);
		assert.match(company, /id="milestones"/);
		assert.match(company, /href="https:\/\/example\.com\/company"/);
		assert.match(company, /Developed by this company/);
		assert.match(company, /Partner collaboration · Published by this company/);
		const parentCard = company.match(
			/href="\/companies\/parent-company\/"[^>]*>(.*?)<\/a>/s,
		)?.[1];
		assert.match(parentCard ?? "", /Parent fixture/);
		assert.doesNotMatch(parentCard ?? "", /hub-relation-role/);
		assert.doesNotMatch(company, /Test short video/);
		assert.match(emptyCompany, /My Role &amp; Focus/);
		assert.doesNotMatch(
			emptyCompany,
			/id="(?:featured-content|journal|related|milestones|resources)"/,
		);
		assert.match(ip, /Test short video/);
		assert.match(ip, /The Concept/);
		assert.match(ip, /Concept marker/);
		assert.match(ip, /id="works"/);
		assert.match(ip, /id="featured-content"/);
		assert.match(ip, /href="https:\/\/example\.com\/ip"/);
		assert.match(ip, /id="update-test-video"/);
		assert.match(ip, /Develops this IP/);
		assert.match(ip, /Partner · Publisher/);
		assert.doesNotMatch(
			emptyIp,
			/The Concept|id="(?:works|featured-content|journal|related|official-links)"/,
		);
		assert.match(project, /Test long video/);
		assert.match(project, /class="eyebrow hub-relation-role"[^>]*>Developer</);
		assert.match(project, /Developed by this project/);
		assert.match(project, /aria-label="Project navigation"/);
		assert.match(project, /id="journal"/);
		assert.match(project, /id="update-test-update"/);
		assert.match(project, /https:\/\/www\.youtube\.com\/watch\?v=AAAAAAAAAAA/);
		assert.doesNotMatch(project, /id="episodes"|id="progress"|id="resources"/);
		assert.doesNotMatch(project, /Test short video/);
		assert.doesNotMatch(
			journal,
			/Test long video|Test short video|Standalone test post/,
		);
		for (const html of [
			home,
			company,
			ip,
			project,
			post,
			feed,
			journal,
			sitemap,
		]) {
			assert.doesNotMatch(
				html,
				/Secret (company|mixed|video draft) marker|secret-company|secret-mixed|draft-video/,
			);
		}
		await assert.rejects(
			access(join(dist, "companies/secret-company/index.html")),
		);
		await assert.rejects(access(join(dist, "updates/secret-mixed/index.html")));
		await put(
			"entries",
			"broken-video.md",
			"---\ntitle: Broken video\ndescription: Missing URL\ntype: video\ndate: 2026-01-05\ndraft: false\n---\nBroken.",
		);
		await assert.rejects(build(), (error) => error.code === 1);
	}));

test("project and company features preserve editorial order, inline anchors and canonical articles", async () =>
	withSiteFixture(async ({ dist, put, build }) => {
		await addPublishedContent(put);
		const publishedFeatures = "[test-update, test-update, test-article]";
		await put(
			"projects",
			"test-project.md",
			`---\ntitle: Published test project\ndescription: A test project\nstatus: building\ncompanyRelations: [{company: test-company, role: developed-by}]\nfeaturedEntries: ${publishedFeatures}\ndraft: false\n---\n`,
		);
		await put(
			"projects",
			"video-fallback.md",
			"---\ntitle: Video fallback project\ndescription: A project without explicit features\nstatus: building\nepisodes: [video-episode, video-episode, test-article]\ndraft: false\n---\n",
		);
		await put(
			"companies",
			"test-company.md",
			`---\ntitle: Published test company\ndescription: A test company\nstatus: active\nkind: legal-entity\npersonalRole: Developer\nfeaturedEntries: ${publishedFeatures}\ndraft: false\n---\n`,
		);
		await put(
			"entries",
			"video-episode.md",
			"---\ntitle: External episode\ndescription: Video fixture\ntype: video\ndate: 2026-01-05\ndraft: false\nexternalUrl: https://youtu.be/AAAAAAAAAAA\nprojects: [video-fallback]\n---\n",
		);
		await put(
			"entries",
			"test-article.mdx",
			"---\ntype: article\ntitle: Published test article\ndescription: Article description\ndate: 2026-01-01\ndraft: false\nprojects: [test-project, video-fallback]\n---\n## Article body\n\nArticle text.",
		);
		await build();
		for (const path of ["projects/test-project", "companies/test-company"]) {
			const html = await readFile(join(dist, path, "index.html"), "utf8");
			assert.deepEqual(sectionLinks(html, "featured-content"), [
				"#update-test-update",
				"/journal/test-article/",
			]);
			const anchor = html.match(
				/<article id="update-test-update"[^>]*>(.*?)<\/article>/s,
			);
			assert.match(anchor?.[1] ?? "", /Update body marker/);
		}
		const fallback = await readFile(
			join(dist, "projects/video-fallback/index.html"),
			"utf8",
		);
		assert.deepEqual(sectionLinks(fallback, "featured-content"), [
			"https://youtu.be/AAAAAAAAAAA",
		]);
		assert.deepEqual(sectionLinks(fallback, "episodes"), [
			"https://youtu.be/AAAAAAAAAAA",
		]);
	}));

test("legacy singular project references are rejected rather than silently published", async () =>
	withSiteFixture(async ({ put, build }) => {
		await put(
			"projects",
			"draft-project.md",
			"---\ntitle: Draft project\ndescription: Hidden\nstatus: building\n---\nDraft.",
		);
		await put(
			"entries",
			"legacy-post.md",
			"---\ntitle: Hidden legacy post\ndescription: Old reference syntax\ntype: post\ndate: 2026-01-01\ndraft: false\nproject: draft-project\n---\nMust not publish.",
		);
		await assert.rejects(build(), (error) => error.code === 1);
	}));
