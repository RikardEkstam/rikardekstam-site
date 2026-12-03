import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { generate, ident, lexer, parse, walk } from "css-tree";

const paletteFile = "src/styles/colours.css";
const paletteProperties = new Set([
	"--paper",
	"--cream",
	"--sand",
	"--graphite",
	"--graphite-surface",
	"--ink",
	"--muted",
	"--muted-inverse",
	"--line",
	"--line-inverse",
	"--black",
	"--white",
	"--brand-green",
	"--brand-blue",
	"--brand-purple",
	"--brand-red",
	"--brand-orange",
	"--status-signal",
]);
const colourFunctions = new Set([
	"rgb",
	"rgba",
	"hsl",
	"hsla",
	"hwb",
	"lab",
	"lch",
	"oklab",
	"oklch",
	"color",
	"device-cmyk",
]);
const inheritedAndSystemPaint = new Set([
	"currentcolor",
	"transparent",
	"highlight",
]);
const namedPaintProperties =
	/^(?:--|(?:-webkit-)?(?:background|border|outline)(?:-|$)|(?:-webkit-)?[a-z-]+-color$|color$|fill$|stroke$|(?:box|text)-shadow$|text-decoration$|column-rule$)/;
const namedPaintFunctions =
	/(?:gradient|^drop-shadow|^color-mix|^light-dark|^contrast-color)$/;

function isPaletteLiteral(filename, declaration, rule) {
	return (
		filename === paletteFile &&
		rule?.prelude.type === "SelectorList" &&
		generate(rule.prelude) === ":root" &&
		paletteProperties.has(declaration.property) &&
		declaration.value.type === "Value" &&
		declaration.value.children.size === 1 &&
		declaration.value.children.first.type === "Hash"
	);
}

export function inspectCss(source, filename) {
	const findings = [];
	const seenPaletteProperties = new Set();
	function report(position, message) {
		findings.push(`${filename}:${position.line}:${position.column} ${message}`);
	}
	const ast = parse(source, {
		filename,
		positions: true,
		parseCustomProperty: true,
		onParseError(error) {
			report(error, "Could not parse CSS for the colour check.");
		},
	});
	walk(ast, {
		visit: "Declaration",
		enter(declaration) {
			if (!this.atrule && isPaletteLiteral(filename, declaration, this.rule)) {
				if (seenPaletteProperties.has(declaration.property)) {
					report(
						declaration.loc.start,
						`Duplicate palette token ${declaration.property}.`,
					);
				}
				seenPaletteProperties.add(declaration.property);
				return;
			}
			const property = ident.decode(declaration.property).toLowerCase();
			walk(declaration.value, function (node) {
				if (node.type === "Raw") {
					report(node.loc.start, `Could not inspect value for ${property}.`);
					return walk.skip;
				}
				if (
					node.type === "Function" &&
					colourFunctions.has(ident.decode(node.name).toLowerCase())
				) {
					report(
						node.loc.start,
						`Use a colour token instead of ${node.name}() in ${property}.`,
					);
					return walk.skip;
				}
				const name =
					node.type === "Identifier"
						? ident.decode(node.name).toLowerCase()
						: "";
				const parentFunction = this.function
					? ident.decode(this.function.name).toLowerCase()
					: "";
				const isNamedColour =
					name &&
					(namedPaintProperties.test(property) ||
						namedPaintFunctions.test(parentFunction)) &&
					!inheritedAndSystemPaint.has(name) &&
					lexer.matchType("named-color", node).matched;
				if (node.type === "Hash" || isNamedColour) {
					report(
						node.loc.start,
						`Use a colour token instead of ${generate(node)} in ${property}.`,
					);
				}
			});
		},
	});
	return findings;
}

async function listCss(directory) {
	const paths = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) paths.push(...(await listCss(path)));
		else if (entry.isFile() && entry.name.endsWith(".css")) paths.push(path);
	}
	return paths.sort();
}

export async function inspectStyles(root) {
	const paths = await listCss(join(root, "src"));
	if (paths.length === 0)
		throw new Error("No source stylesheets were checked.");
	const findings = [];
	for (const path of paths) {
		const filename = relative(root, path).split(sep).join("/");
		findings.push(...inspectCss(await readFile(path, "utf8"), filename));
	}
	return { count: paths.length, findings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	const root = fileURLToPath(new URL("..", import.meta.url));
	const { count, findings } = await inspectStyles(root);
	if (findings.length) {
		console.error(findings.join("\n"));
		process.exitCode = 1;
	} else {
		console.log(`Colour tokens checked in ${count} source stylesheets.`);
	}
}
