import { site } from "../config";

type HubEntity = { kind: "project" | "company"; path: string };

export type PageEntity =
	| { kind: "project"; status: string }
	| { kind: "company" }
	| { kind: "article"; date: Date; updated?: Date; hubs: HubEntity[] };

function hubEntityId(url: URL, kind: HubEntity["kind"]) {
	const id = new URL(url);
	id.hash = kind === "company" ? "organization" : "project";
	return id.href;
}

export function pageStructuredData({
	canonical,
	path,
	title,
	description,
	entity,
	noindex,
}: {
	canonical: URL;
	path: string;
	title: string;
	description: string;
	entity?: PageEntity;
	noindex: boolean;
}) {
	if (noindex) return undefined;
	const origin = canonical.origin;
	const profile = new URL("/about/", origin).href;
	const author = {
		"@type": "Person",
		"@id": `${profile}#person`,
		name: site.name,
		url: profile,
		sameAs: [site.github],
	};
	const base = {
		"@context": "https://schema.org",
		url: canonical.href,
		description,
	};
	if (entity?.kind === "project")
		return {
			...base,
			"@type": "CreativeWork",
			"@id": hubEntityId(canonical, "project"),
			name: title,
			creativeWorkStatus: entity.status,
		};
	if (entity?.kind === "company")
		return {
			...base,
			"@type": "Organization",
			"@id": hubEntityId(canonical, "company"),
			name: title,
		};
	if (entity?.kind === "article")
		return {
			...base,
			"@type": "BlogPosting",
			"@id": `${canonical.href}#article`,
			headline: title,
			author,
			datePublished: entity.date.toISOString(),
			dateModified: (entity.updated ?? entity.date).toISOString(),
			...(entity.hubs.length && {
				about: entity.hubs.map((hub) => ({
					"@id": hubEntityId(new URL(hub.path, origin), hub.kind),
				})),
			}),
		};
	if (path === "/about/")
		return { ...base, "@type": "ProfilePage", mainEntity: author };
	return undefined;
}

export function serializeStructuredData(value: object) {
	// Prevent Markdown frontmatter from terminating the raw HTML script element.
	return JSON.stringify(value).replaceAll("<", "\\u003c");
}
