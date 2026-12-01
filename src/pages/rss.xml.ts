import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { entryUrl, publishedContent } from "../lib/content";

export async function GET(context: APIContext) {
	const { entries } = await publishedContent();
	if (!context.site)
		throw new Error("Astro RSS requires a configured site URL.");
	return rss({
		title: "Rikard Ekstam — In progress",
		description: "Technical notes and project updates from the workbench.",
		site: context.site,
		trailingSlash: false,
		items: entries.map((entry) => ({
			title: entry.data.title,
			description: entry.data.description,
			pubDate: entry.data.date,
			link: new URL(entryUrl(entry), context.site).href,
		})),
		customData: "<language>en</language>",
	});
}
