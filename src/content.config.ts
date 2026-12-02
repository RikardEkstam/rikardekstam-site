import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const url = z.url({ protocol: /^https?$/ });
const link = z.object({ label: z.string().min(1), url });
const base = {
	title: z.string().min(1),
	description: z.string().min(1),
	draft: z.boolean().default(true),
};
const hub = {
	...base,
	featured: z.boolean().default(false),
	order: z.number().default(0),
	tags: z.array(z.string()).default([]),
	image: z.string().optional(),
	imageAlt: z.string().optional(),
	links: z.array(link).default([]),
	resources: z.array(link).default([]),
	milestones: z
		.array(z.object({ title: z.string().min(1), date: z.coerce.date() }))
		.default([]),
};
const imageAlt = (data: { image?: string; imageAlt?: string }) =>
	!data.image || Boolean(data.imageAlt?.trim());
const companiesRelation = z.object({
	company: reference("companies"),
	role: z.enum([
		"operated-by",
		"developed-by",
		"published-by",
		"partner",
		"licensee",
	]),
});
const ipRelation = z.object({
	ip: reference("ip"),
	role: z.enum(["develops", "uses", "adapts"]),
});
const loader = (name: string) =>
	glob({ pattern: "**/*.{md,mdx}", base: `./src/content/${name}` });
const projects = defineCollection({
	loader: loader("projects"),
	schema: z
		.object({
			...hub,
			status: z.enum(["exploring", "building", "released", "paused"]),
			companyRelations: z.array(companiesRelation).default([]),
			ipRelations: z.array(ipRelation).default([]),
			goal: z.string().optional(),
			startedAt: z.coerce.date().optional(),
			introVideo: reference("entries").optional(),
			featuredEntries: z.array(reference("entries")).max(3).default([]),
			episodes: z.array(reference("entries")).default([]),
			progress: z
				.array(
					z.object({
						title: z.string().min(1),
						status: z.enum(["done", "current", "next"]),
					}),
				)
				.default([]),
			outcomes: z.array(z.string()).default([]),
			lessons: z.array(z.string()).default([]),
		})
		.refine(imageAlt, { message: "Project images need imageAlt." }),
});
const companies = defineCollection({
	loader: loader("companies"),
	schema: z
		.object({
			...hub,
			status: z.enum(["planned", "active", "paused", "closed", "archived"]),
			kind: z.enum(["legal-entity", "studio", "imprint", "business-unit"]),
			personalRole: z.string().min(1),
			featuredEntries: z.array(reference("entries")).max(3).default([]),
			legalName: z.string().optional(),
			officialUrl: url.optional(),
			parentCompany: reference("companies").optional(),
		})
		.refine(imageAlt, { message: "Company images need imageAlt." }),
});
const ip = defineCollection({
	loader: loader("ip"),
	schema: z
		.object({
			...hub,
			status: z.enum([
				"concept",
				"development",
				"released",
				"dormant",
				"archived",
			]),
			kind: z.enum([
				"brand",
				"fictional-universe",
				"franchise",
				"game-ip",
				"other",
			]),
			ownerCompany: reference("companies").optional(),
			companyRelations: z.array(companiesRelation).default([]),
			works: z.array(link).default([]),
			concept: z.string().trim().min(1).optional(),
			featuredEntries: z.array(reference("entries")).max(3).default([]),
			officialUrl: url.optional(),
		})
		.refine(imageAlt, { message: "IP images need imageAlt." }),
});
function isYouTubeUrl(value: string) {
	try {
		const parsed = new URL(value);
		if (
			parsed.protocol !== "https:" ||
			parsed.username ||
			parsed.password ||
			parsed.port
		)
			return false;
		const videoId = /^[A-Za-z0-9_-]{11}$/;
		const segments = parsed.pathname.split("/").filter(Boolean);
		if (parsed.hostname === "youtu.be")
			return segments.length === 1 && videoId.test(segments[0] ?? "");
		const hosts = ["www.youtube.com", "youtube.com", "m.youtube.com"];
		if (!hosts.includes(parsed.hostname)) return false;
		if (parsed.pathname === "/watch")
			return videoId.test(parsed.searchParams.get("v") ?? "");
		return (
			segments.length === 2 &&
			["shorts", "live"].includes(segments[0] ?? "") &&
			videoId.test(segments[1] ?? "")
		);
	} catch {
		return false;
	}
}

const entries = defineCollection({
	loader: loader("entries"),
	schema: z
		.strictObject({
			...base,
			type: z.enum(["article", "video", "short", "post"]),
			date: z.coerce.date(),
			updated: z.coerce.date().optional(),
			tags: z.array(z.string()).default([]),
			image: z.string().optional(),
			imageAlt: z.string().optional(),
			externalUrl: url.optional(),
			projects: z.array(reference("projects")).default([]),
			companies: z.array(reference("companies")).default([]),
			ip: z.array(reference("ip")).default([]),
		})
		.refine(imageAlt, { message: "Entry images need imageAlt." })
		.refine(
			(data) => {
				if (data.type !== "video" && data.type !== "short") return true;
				if (data.draft && !data.externalUrl) return true;
				return Boolean(data.externalUrl && isYouTubeUrl(data.externalUrl));
			},
			{ message: "Videos and Shorts need a valid HTTPS YouTube URL." },
		),
});
export const collections = { projects, companies, ip, entries };
