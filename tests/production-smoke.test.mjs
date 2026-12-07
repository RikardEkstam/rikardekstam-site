import assert from "node:assert/strict";
import test from "node:test";

import { checkProduction } from "../scripts/check-production-smoke.mjs";

const html = (title, body) =>
	"<title>" + title + "</title><main>" + body + "</main>";
const fixtures = new Map([
	[
		"/",
		html(
			"Rikard Ekstam | In Progress",
			'I build stuff. <a href="/projects/">Projects</a>',
		),
	],
	[
		"/projects/homelab/",
		html(
			"Homelab | Rikard Ekstam",
			'From the Journal <a href="/journal/network-cleanup-before-self-hosting/">Case</a>',
		),
	],
	[
		"/journal/network-cleanup-before-self-hosting/",
		html(
			"I Tested the Network Boundaries Before Adding More Services",
			"DNS and network isolation",
		),
	],
]);
const response = (body, options = {}) =>
	new Response(body, {
		headers: { "content-type": "text/html; charset=utf-8" },
		...options,
	});

test("requests only three fixed HTTPS paths, using GET and no redirects", async () => {
	const requested = [];
	const results = await checkProduction({
		fetchPage: (url, options) => {
			assert.equal(url.origin, "https://rikardekstam.com");
			assert.equal(options.method, "GET");
			assert.equal(options.redirect, "manual");
			assert.ok(options.signal instanceof AbortSignal);
			requested.push(url.pathname);
			return response(fixtures.get(url.pathname));
		},
	});
	assert.deepEqual(requested, [...fixtures.keys()]);
	assert.deepEqual(
		results.map(({ result }) => result),
		Array(3).fill("PASS"),
	);
});

test("a 200 fallback or content outside main does not pass", async () => {
	const results = await checkProduction({
		fetchPage: (url) =>
			response(
				url.pathname === "/"
					? '<title>Rikard Ekstam | In Progress</title><main>Fallback</main><a href="/projects/">I build stuff.</a>'
					: fixtures.get(url.pathname),
			),
	});
	assert.deepEqual(
		results.map(({ result }) => result),
		["missing expected page content", "PASS", "PASS"],
	);
});

test("redirects, non-HTML and aborted requests get clear statuses", async () => {
	let i = 0;
	const results = await checkProduction({
		fetchPage: () => {
			i++;
			if (i === 1) return new Response(null, { status: 301 });
			if (i === 2)
				return response("invalid content type", {
					headers: { "content-type": "text/plain" },
				});
			throw new DOMException("body not for logs", "TimeoutError");
		},
	});
	assert.deepEqual(
		results.map(({ result }) => result),
		["HTTP 301 (expected 200)", "expected HTML", "request timed out"],
	);
});

test("transport failure does not expose its raw error", async () => {
	const results = await checkProduction({
		fetchPage: () => {
			throw new Error("raw transport detail");
		},
	});
	assert.deepEqual(
		results.map(({ result }) => result),
		Array(3).fill("request failed"),
	);
});
