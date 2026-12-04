import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";

const permanentOrigin = "https://rikardekstam.com";
const site =
	process.env.VERCEL_ENV === "production"
		? permanentOrigin
		: process.env.SITE_URL || permanentOrigin;
export default defineConfig({
	site,
	output: "static",
	trailingSlash: "always",
	integrations: [mdx()],
	markdown: { shikiConfig: { theme: "github-dark" } },
});
