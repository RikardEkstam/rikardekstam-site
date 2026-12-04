export function sitemapResponse(
	origin: URL | undefined,
	paths: string[],
	root: "sitemapindex" | "urlset",
) {
	if (!origin) throw new Error("Sitemap requires an explicit site origin.");
	const item = root === "sitemapindex" ? "sitemap" : "url";
	const entries = paths.map((path) => {
		const url = new URL(path, origin).href.replaceAll("&", "&amp;");
		return `<${item}><loc>${url}</loc></${item}>`;
	});
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</${root}>\n`,
		{ headers: { "Content-Type": "application/xml; charset=utf-8" } },
	);
}
