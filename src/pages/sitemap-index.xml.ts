import type { APIContext } from "astro";
import { sitemapResponse } from "../lib/sitemap";

export function GET({ site }: APIContext) {
	return sitemapResponse(site, ["/sitemap-0.xml"], "sitemapindex");
}
