import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { inspectCss, inspectStyles } from "../scripts/check-css-colours.mjs";

const stylesheet = "src/styles/example.css";
const palette = "src/styles/colours.css";

test("accepts token paints, inherited and system paints, and non-paint syntax", () => {
	const source = `
		/* Do not confuse #123 or rgb(0, 0, 0) in a comment with paint. */
		#cab {
			color: var(--text, currentColor);
			outline-color: Highlight;
			background: linear-gradient(90deg, var(--accent), transparent);
			box-shadow: 0 0 3px color-mix(in srgb, var(--black) 6%, transparent);
			mask-image: url("shape.svg#abc");
			content: "#bad";
			font-family: Coral;
		}
	`;
	assert.deepEqual(inspectCss(source, stylesheet), []);
});

test("rejects hex, named and functional colours, including in nested values", () => {
	const findings = inspectCss(
		`@media (width > 30rem) {
			.card {
				color: var(--text, ReD);
				background: linear-gradient(#abc4, oklch(0.5 0.1 120));
				border-color: rgba(0, 0, 0, 0.5);
			}
		}`,
		stylesheet,
	);
	assert.equal(findings.length, 4);
	assert.match(findings[0], /^src\/styles\/example\.css:3:\d+ .*ReD.*color/);
	assert.match(findings[1], /#abc4/);
	assert.match(findings[2], /oklch\(\)/);
	assert.match(findings[3], /rgba\(\)/);
});

test("limits the literal exception to a single definition of each approved root token", () => {
	assert.deepEqual(
		inspectCss(":root { --ink: #20211e; --status-signal: #acd262; }", palette),
		[],
	);
	assert.equal(inspectCss(":root { --ink: #20211e; }", stylesheet).length, 1);
	assert.equal(
		inspectCss(":root { --new-paint: #abc; } .card { --ink: #abc; }", palette)
			.length,
		2,
	);
	assert.equal(
		inspectCss("@media (width > 30rem) { :root { --ink: #abc; } }", palette)
			.length,
		1,
	);
	assert.match(
		inspectCss(":root { --ink: #abc; --ink: #def; }", palette)[0],
		/Duplicate palette token/,
	);
});

test("finds a new plain stylesheet and reports a synthetic policy regression", async () => {
	const root = await mkdtemp(join(tmpdir(), "css-colours-"));
	try {
		const dir = join(root, "src", "components");
		await mkdir(dir, { recursive: true });
		const css = join(dir, "regression.css");
		await writeFile(css, ".sample { color: var(--text); }");
		assert.deepEqual(await inspectStyles(root), { count: 1, findings: [] });
		await writeFile(css, ".sample { color: #bada55; }");
		const result = await inspectStyles(root);
		assert.equal(result.count, 1);
		assert.match(
			result.findings[0],
			/^src\/components\/regression\.css:1:\d+ .*#bada55/,
		);
	} finally {
		await rm(root, { force: true, recursive: true });
	}
});
