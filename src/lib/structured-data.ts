import { site } from "../config";

export type PageEntity =
	| { kind: "project"; status: string }
	| { kind: "article"; date: Date; updated?: Date; projectPaths: string[] };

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
			"@id": `${canonical.href}#project`,
			name: title,
			creativeWorkStatus: entity.status,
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
			...(entity.projectPaths.length && {
				about: entity.projectPaths.map((projectPath) => ({
					"@id": new URL(`${projectPath}#project`, origin).href,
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
