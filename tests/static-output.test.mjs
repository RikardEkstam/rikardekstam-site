import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { inspectStaticOutput } from "../scripts/check-static-output.mjs";

const script = fileURLToPath(
	new URL("../scripts/check-static-output.mjs", import.meta.url),
);

async function fixture(t, files) {
	const root = await mkdtemp(join(tmpdir(), "in-progress-static-"));
	t.after(() => rm(root, { force: true, recursive: true }));
	for (const [file, contents] of Object.entries(files)) {
		const path = join(root, file);
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, contents);
	}
	return root;
}

function deterministicBytes(length) {
	return Buffer.concat(
		Array.from({ length: Math.ceil(length / 32) }, (_, n) =>
			createHash("sha256").update(String(n)).digest(),
		),
	).subarray(0, length);
}

test("resolves generated routes, aliases, fragments, encoded paths and local assets without fetching externals", async (t) => {
	const root = await fixture(t, {
		"index.html": `<main id="top"><a href="https://rikardekstam-site.vercel.app/guide#caf%C3%A9">Guide</a>
			<a href="https://rikardekstam.com/guide/?mode=docs#caf%C3%A9">Guide</a>
			<a href="https://example.invalid/path">External</a>
			<a href="mailto:test@example.invalid">Email</a>
			<link rel="stylesheet" href="/assets/base.css">
			<meta property="og:image" content="https://www.rikardekstam.com/images/a%20pic.png">
			<picture><source srcset="/images/pic.png 1x, data:image/png;base64,fixture 2x">
				<img alt="" src="/images/a%20pic.png"></picture>
			<style>div{background:url('/images/pic.png')}</style>
			<div style="background: url(/images/pic.png)"></div></main>`,
		"404.html": '<link rel="canonical" href="/404/"><a href="/">Home</a>',
		"guide/index.html": `<h1 id="café">Guide</h1><a href="../#top">Home</a><script src="../assets/site.js"></script>`,
		"assets/base.css": `@import "nested.css"; div{background:url("../images/pic.png")}`,
		"assets/nested.css": `@font-face{font-family: Fixture;src:url('./font.woff2')}`,
		"assets/font.woff2": "fixture",
		"assets/site.js": "console.log('fixture');",
		"images/a pic.png": "fixture",
		"images/pic.png": "fixture",
	});
	const result = await inspectStaticOutput(root);
	assert.deepEqual(result.findings, []);
	assert.equal(result.pages, 3);
	assert.equal(result.assets, 2);
	assert.equal(result.external, 1);
});

test("CLI fails for a missing route, anchor and built image/CSS asset", async (t) => {
	const root = await fixture(t, {
		"index.html": `<a href="/missing/">Missing page</a>
			<a href="/guide/#missing">Stale anchor</a>
			<img alt="" srcset="/images/missing.webp 1x, /images/exists.webp 2x">
			<link rel="stylesheet" href="/styles.css">`,
		"guide/index.html": "<h1>Guide</h1>",
		"images/exists.webp": "fixture",
		"styles.css": `body { background:url("/images/missing-css.png") }`,
	});
	const run = spawnSync(process.execPath, [script, root], {
		encoding: "utf8",
		timeout: 10000,
	});
	assert.ifError(run.error);
	assert.equal(run.status, 1);
	assert.match(run.stderr, /missing internal target: "\/missing\//);
	assert.match(run.stderr, /missing internal anchor: "\/guide\/#missing/);
	assert.match(run.stderr, /missing asset: "\/images\/missing\.webp/);
	assert.match(run.stderr, /missing asset: "\/images\/missing-css\.png/);
});

test("CLI fails for actual gzip or raster size increases without using wall-clock timings", async (t) => {
	const bytes = deterministicBytes(64 * 1024);
	const root = await fixture(t, {
		"index.html":
			'<script src="/bundle.js"></script><img src="/image.webp" alt="">',
		"bundle.js": `window.payload="${bytes.toString("hex")}";`,
		"image.webp": Buffer.alloc(512 * 1024 + 1),
	});
	const run = spawnSync(process.execPath, [script, root], {
		encoding: "utf8",
		timeout: 10000,
	});
	assert.ifError(run.error);
	assert.equal(run.status, 1);
	assert.match(run.stderr, /page budget exceeded/);
	assert.match(run.stderr, /raster budget exceeded: 524289/);
});
