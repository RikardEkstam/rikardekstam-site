import { existsSync } from "node:fs";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

const verificationOnly = existsSync(
	new URL("./src/content/verification-only.marker", import.meta.url),
);
if (
	verificationOnly &&
	(process.env.VERCEL_ENV === "production" ||
		process.env.VERCEL_TARGET_ENV === "production" ||
		process.env.SITE_INDEXABLE === "true")
) {
	throw new Error("Verification fixtures must never enter production.");
}

const site = process.env.SITE_URL || "https://rikardekstam-site.vercel.app";
export default defineConfig({
	site,
	output: "static",
	trailingSlash: "always",
	integrations: [mdx(), sitemap()],
	markdown: { shikiConfig: { theme: "github-dark" } },
});
