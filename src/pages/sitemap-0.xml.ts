import type { APIContext } from "astro";
import { entryUrl, hubUrl, publishedContent } from "../lib/content";
import { sitemapResponse } from "../lib/sitemap";

export async function GET({ site }: APIContext) {
	const { projects, companies, ip, journal, entries } =
		await publishedContent();
	const standalone = entries.filter(
		({ data }) => data.type === "post" && !data.projects.length,
	);
	return sitemapResponse(
		site,
		[
			"/",
			"/about/",
			...(projects.length ? ["/projects/"] : []),
			...(companies.length ? ["/companies/"] : []),
			...(ip.length ? ["/ip/"] : []),
			...(journal.length ? ["/journal/"] : []),
			...[...projects, ...companies, ...ip].map(hubUrl),
			...[...journal, ...standalone].map(entryUrl),
		],
		"urlset",
	);
}
