import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { parse as parseCss, walk as walkCss } from "css-tree";
import { parse as parseHtml } from "parse5";

const origin = "https://rikardekstam.com";
const knownHosts = [
	"rikardekstam.com",
	"www.rikardekstam.com",
	"rikardekstam-site.vercel.app",
];
const defaultBudgets = Object.freeze({
	pageGzipBytes: 24 * 1024,
	rasterBytes: 512 * 1024,
});
const raster = /\.(?:avif|gif|jpe?g|png|webp)$/iu;
const whitespace = /^[\t\n\f\r ]$/u;
const buildFile = /\.(?:css|[cm]?js)$/iu;

async function listFiles(root, directory = root) {
	const entries = await readdir(directory, { withFileTypes: true });
	const names = [];
	for (const entry of entries) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) names.push(...(await listFiles(root, path)));
		else if (entry.isFile())
			names.push(relative(root, path).split(sep).join("/"));
	}
	return names.sort();
}

function outputUrl(filename, site) {
	const encoded = filename.split("/").map(encodeURIComponent).join("/");
	if (filename === "index.html" || filename.endsWith("/index.html"))
		return new URL(`/${encoded.slice(0, -"index.html".length)}`, site);
	return new URL(`/${encoded}`, site);
}

function htmlNodes(node, visit) {
	visit(node);
	// A template's inert content is not fetched or navigable by a visitor.
	for (const child of node.childNodes ?? []) htmlNodes(child, visit);
}

function srcsetUrls(input) {
	// Consume URL tokens before descriptors; a data URL may contain commas.
	const urls = [];
	let i = 0;
	while (i < input.length) {
		while (i < input.length && (whitespace.test(input[i]) || input[i] === ","))
			i++;
		const start = i;
		while (i < input.length && !whitespace.test(input[i])) i++;
		if (start === i) break;
		const url = input.slice(start, i).replace(/,+$/u, "");
		urls.push(url);
		if (input[i - 1] === ",") continue;
		let depth = 0;
		while (i < input.length) {
			const char = input[i++];
			if (char === "," && depth === 0) break;
			if (char === "(") depth++;
			if (char === ")" && depth > 0) depth--;
		}
	}
	return urls;
}

function cssReferences(text, context = "stylesheet") {
	const urls = [];
	walkCss(parseCss(text, { context, parseCustomProperty: true }), (node) => {
		if (node.type === "Url") urls.push(node.value);
		if (node.type === "Atrule" && node.name.toLowerCase() === "import") {
			const first = node.prelude?.children.first;
			if (first?.type === "String") urls.push(first.value);
		}
	});
	return urls;
}

function inspectHtml(source, errorDocument) {
	const ids = new Set();
	const refs = [];
	const styleBlocks = [];
	let baseHref;
	htmlNodes(parseHtml(source), (node) => {
		if (!node.attrs) return;
		const attrs = Object.fromEntries(
			node.attrs.map(({ name, value }) => [name, value]),
		);
		if (attrs.id) ids.add(attrs.id);
		const tag = node.tagName;
		if (tag === "a" && attrs.name) ids.add(attrs.name);
		if (tag === "base") {
			baseHref ??= attrs.href;
			return;
		}
		const add = (value, role) => {
			if (value !== undefined) refs.push({ value, role });
		};
		if (["a", "area"].includes(tag)) add(attrs.href, "link");
		if (tag === "link") {
			const rel = (attrs.rel ?? "").toLowerCase().split(/\s+/u);
			// A served error document has no routable page canonical of its own.
			if (errorDocument && rel.includes("canonical")) return;
			if (!rel.some((name) => ["dns-prefetch", "preconnect"].includes(name))) {
				const role = rel.some((name) =>
					["canonical", "alternate"].includes(name),
				)
					? "link"
					: "asset";
				add(attrs.href, role);
			}
			for (const value of srcsetUrls(attrs.imagesrcset ?? ""))
				add(value, "asset");
		}
		if (["image", "use"].includes(tag)) add(attrs.href, "asset");
		if (
			[
				"audio",
				"embed",
				"img",
				"input",
				"script",
				"source",
				"track",
				"video",
			].includes(tag)
		)
			add(attrs.src, "asset");
		if (tag === "iframe") add(attrs.src, "link");
		if (tag === "object") add(attrs.data, "asset");
		if (tag === "video") add(attrs.poster, "asset");
		if (["img", "source"].includes(tag))
			for (const value of srcsetUrls(attrs.srcset ?? "")) add(value, "asset");
		if (
			tag === "meta" &&
			/^(?:og:(?:image|video|audio)(?::(?:url|secure_url))?|twitter:image(?::src)?)$/iu.test(
				attrs.property ?? attrs.name ?? "",
			)
		)
			add(attrs.content, "asset");
		if (tag === "style")
			styleBlocks.push({
				text: (node.childNodes ?? [])
					.map((child) => child.value ?? "")
					.join(""),
				context: "stylesheet",
			});
		if (attrs.style)
			styleBlocks.push({ text: attrs.style, context: "declarationList" });
	});
	return { ids, refs, styleBlocks, baseHref };
}

function resolveTarget(value, from, hosts, files, role) {
	if (!value.trim() || (role === "asset" && value.trim().startsWith("#")))
		return {};
	let url;
	try {
		url = new URL(value, from);
	} catch {
		return { invalid: "invalid URL" };
	}
	if (!["http:", "https:"].includes(url.protocol)) return {};
	if (!hosts.has(url.host)) return { external: true };
	let filename;
	try {
		filename = decodeURIComponent(url.pathname.slice(1));
	} catch {
		return { invalid: "invalid percent encoding" };
	}
	if (filename.endsWith("/") || filename === "") {
		if (role === "asset") return { invalid: "asset points to a directory" };
		filename += "index.html";
	} else if (
		role === "link" &&
		!files.has(filename) &&
		files.has(`${filename}/index.html`)
	) {
		filename += "/index.html";
	}
	return { filename, hash: url.hash };
}

function assertBudgets(budgets) {
	for (const key of Object.keys(defaultBudgets))
		if (!Number.isSafeInteger(budgets[key]) || budgets[key] <= 0)
			throw new Error(`Invalid budget: ${key}`);
}

export async function inspectStaticOutput(directory, options = {}) {
	const budgets = { ...defaultBudgets, ...options.budgets };
	assertBudgets(budgets);
	const site = new URL(options.site ?? origin);
	const hosts = new Set([...knownHosts, site.host]);
	const names = await listFiles(directory);
	const files = new Set(names);
	if (!files.has("index.html"))
		throw new Error("No built homepage in output directory.");
	const output = {
		pages: 0,
		assets: 0,
		external: 0,
		maxPageGzip: 0,
		maxRaster: 0,
		findings: [],
	};
	const pages = new Map();
	const dependencies = new Map();
	const gzipCache = new Map();
	const read = (file) => readFile(join(directory, file));
	const gzipBytes = async (file) => {
		if (!gzipCache.has(file))
			gzipCache.set(file, gzipSync(await read(file), { level: 9 }).byteLength);
		return gzipCache.get(file);
	};
	for (const filename of names.filter((file) => file.endsWith(".html"))) {
		pages.set(
			filename,
			inspectHtml(
				(await read(filename)).toString("utf8"),
				filename === "404.html",
			),
		);
	}
	function check(value, from, file, role) {
		const { filename, invalid, external, hash } = resolveTarget(
			value,
			from,
			hosts,
			files,
			role,
		);
		if (external) output.external++;
		if (invalid) {
			output.findings.push(`${file}: ${invalid}: ${JSON.stringify(value)}`);
			return;
		}
		if (!filename) return;
		if (!files.has(filename)) {
			output.findings.push(
				`${file}: missing ${role === "asset" ? "asset" : "internal target"}: ${JSON.stringify(value)}`,
			);
			return;
		}
		const target = pages.get(filename);
		const anchor = hash?.slice(1).split(":~:")[0];
		if (role === "link" && anchor && target) {
			try {
				if (!target.ids.has(decodeURIComponent(anchor)))
					output.findings.push(
						`${file}: missing internal anchor: ${JSON.stringify(value)}`,
					);
			} catch {
				output.findings.push(
					`${file}: invalid anchor encoding: ${JSON.stringify(value)}`,
				);
			}
		}
		return filename;
	}
	for (const filename of names) {
		if (raster.test(filename)) {
			const size = (await read(filename)).byteLength;
			output.assets++;
			output.maxRaster = Math.max(output.maxRaster, size);
			if (size > budgets.rasterBytes)
				output.findings.push(
					`${filename}: raster budget exceeded: ${size} > ${budgets.rasterBytes} bytes`,
				);
		}
		if (!filename.endsWith(".css")) continue;
		const from = outputUrl(filename, site);
		const refs = cssReferences((await read(filename)).toString("utf8"));
		dependencies.set(
			filename,
			refs
				.map((value) => check(value, from, filename, "asset"))
				.filter(Boolean),
		);
	}
	for (const [filename, document] of pages) {
		const url = outputUrl(filename, site);
		const from =
			document.baseHref === undefined ? url : new URL(document.baseHref, url);
		const pageAssets = new Set();
		function addAsset(asset) {
			if (!asset || !buildFile.test(asset) || pageAssets.has(asset)) return;
			pageAssets.add(asset);
			for (const dependency of dependencies.get(asset) ?? [])
				addAsset(dependency);
		}
		for (const { value, role } of document.refs) {
			const found = check(value, from, filename, role);
			if (role === "asset") addAsset(found);
		}
		for (const { text, context } of document.styleBlocks) {
			for (const value of cssReferences(text, context))
				addAsset(check(value, from, filename, "asset"));
		}
		const size =
			(await gzipBytes(filename)) +
			(await Promise.all([...pageAssets].map(gzipBytes))).reduce(
				(sum, size) => sum + size,
				0,
			);
		output.pages++;
		output.maxPageGzip = Math.max(output.maxPageGzip, size);
		if (size > budgets.pageGzipBytes)
			output.findings.push(
				`${filename}: page budget exceeded: ${size} > ${budgets.pageGzipBytes} gzip bytes (HTML + linked CSS/JS)`,
			);
	}
	return output;
}

async function main() {
	try {
		const result = await inspectStaticOutput(
			resolve(process.argv[2] ?? "dist"),
			{
				site: process.env.SITE_URL || origin,
			},
		);
		console.log(
			`Static output: ${result.pages} HTML pages, ${result.assets} raster images, ${result.external} external references skipped (no network).`,
		);
		console.log(
			`Largest HTML + linked CSS/JS: ${result.maxPageGzip}/${defaultBudgets.pageGzipBytes} gzip bytes; largest raster image: ${result.maxRaster}/${defaultBudgets.rasterBytes} bytes.`,
		);
		for (const finding of result.findings) console.error(finding);
		if (result.findings.length > 0) process.exitCode = 1;
	} catch (error) {
		console.error(`Static output check failed: ${error.message}`);
		process.exitCode = 1;
	}
}

if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
	await main();
