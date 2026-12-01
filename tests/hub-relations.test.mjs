import assert from "node:assert/strict";
import { test } from "node:test";
import {
	entryUrl,
	isPublishedEntry,
	relatedEntries,
} from "../src/lib/hub-relations.mjs";

const ref = (id) => ({ id });
const entry = (id, fields = {}) => ({
	id,
	data: {
		draft: false,
		type: "post",
		date: new Date("2026-01-01"),
		projects: [],
		companies: [],
		ip: [],
		...fields,
	},
});
const project = {
	id: "p",
	data: {
		companyRelations: [
			{ company: ref("c"), role: "developed-by" },
			{ company: ref("partner"), role: "partner" },
		],
		ipRelations: [{ ip: ref("i"), role: "develops" }],
	},
};
const all = [
	entry("a", { projects: [ref("p")], companies: [ref("c")] }),
	entry("b", { projects: [ref("p")] }),
	entry("c", { companies: [ref("c")] }),
	entry("d"),
];
test("deduplicates direct and derived relations, keeps stable ordering, excludes unrelated hubs", () => {
	assert.deepEqual(
		relatedEntries(all, [project], "companies", "c").map((item) => item.id),
		["a", "b", "c"],
	);
	assert.deepEqual(relatedEntries(all, [project], "companies", "partner"), []);
	assert.deepEqual(
		relatedEntries(all, [project], "ip", "i").map((item) => item.id),
		["a", "b"],
	);
	assert.deepEqual(
		relatedEntries(all, [project], "projects", "p").map((item) => item.id),
		["a", "b"],
	);
	assert.deepEqual(relatedEntries(all, [project], "companies", "parent"), []);
});
test("drafts and mixed public/draft direct references remain unpublished", () => {
	const ids = new Map([
		["projects", new Set(["p"])],
		["companies", new Set(["c"])],
		["ip", new Set(["i"])],
	]);
	assert.equal(isPublishedEntry(all[0], ids), true);
	assert.equal(isPublishedEntry(entry("draft", { draft: true }), ids), false);
	assert.equal(
		isPublishedEntry(
			entry("mixed", { projects: [ref("p"), ref("draft-project")] }),
			ids,
		),
		false,
	);
	assert.equal(isPublishedEntry(entry("global"), ids), true);
});
test("preserves journal and project log links and chooses canonical standalone and YouTube URLs", () => {
	assert.equal(
		entryUrl(entry("article", { type: "article" })),
		"/journal/article/",
	);
	assert.equal(entryUrl(all[0]), "/projects/p/#update-a");
	assert.equal(entryUrl(all[3]), "/updates/d/");
	for (const type of ["video", "short"]) {
		assert.equal(
			entryUrl(entry(type, { type, externalUrl: "https://youtu.be/example" })),
			"https://youtu.be/example",
		);
		assert.throws(
			() => entryUrl(entry(type, { type })),
			/Missing external URL/,
		);
	}
});
