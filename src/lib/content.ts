import { type CollectionEntry, getCollection } from "astro:content";
import {
	compareEntries,
	directReferences,
	isPublishedEntry,
	relatedEntries,
} from "./hub-relations.mjs";

export { entryUrl } from "./hub-relations.mjs";

export type HubCollection = "projects" | "companies" | "ip";
export type Hub =
	| CollectionEntry<"projects">
	| CollectionEntry<"companies">
	| CollectionEntry<"ip">;
export type Entry = CollectionEntry<"entries">;
export const hubUrl = (hub: Hub) => `/${hub.collection}/${hub.id}/`;

export async function publishedContent() {
	const [allProjects, allCompanies, allIp, allEntries] = await Promise.all([
		getCollection("projects"),
		getCollection("companies"),
		getCollection("ip"),
		getCollection("entries"),
	]);
	const allHubs: Hub[] = [...allProjects, ...allCompanies, ...allIp];
	const ids = new Map<HubCollection, Set<string>>([
		["projects", new Set(allProjects.map((p) => p.id))],
		["companies", new Set(allCompanies.map((p) => p.id))],
		["ip", new Set(allIp.map((p) => p.id))],
	]);
	const checkReference = (
		owner: string,
		collection: HubCollection,
		id: string,
	) => {
		if (!ids.get(collection)?.has(id))
			throw new Error(`Unknown ${collection} ${id} referenced by ${owner}.`);
	};
	const checkUnique = (owner: string, refs: string[]) => {
		if (new Set(refs).size !== refs.length)
			throw new Error(`Duplicate reference in ${owner}.`);
	};
	for (const item of [...allHubs, ...allEntries]) {
		if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id))
			throw new Error(
				`Invalid slug: ${item.id}. Use a lowercase, hyphenated filename without subdirectories.`,
			);
	}
	for (const project of allProjects) {
		for (const { company } of project.data.companyRelations)
			checkReference(project.id, "companies", company.id);
		for (const { ip } of project.data.ipRelations)
			checkReference(project.id, "ip", ip.id);
		checkUnique(
			project.id,
			project.data.companyRelations.map((r) => `${r.company.id}:${r.role}`),
		);
		checkUnique(
			project.id,
			project.data.ipRelations.map((r) => `${r.ip.id}:${r.role}`),
		);
	}
	for (const company of allCompanies) {
		if (company.data.parentCompany) {
			checkReference(company.id, "companies", company.data.parentCompany.id);
			const visited = new Set([company.id]);
			let parent: string | undefined = company.data.parentCompany.id;
			while (parent) {
				if (visited.has(parent))
					throw new Error(`Company parent cycle at ${company.id}.`);
				visited.add(parent);
				parent = allCompanies.find((item) => item.id === parent)?.data
					.parentCompany?.id;
			}
		}
	}
	for (const item of allIp) {
		if (item.data.ownerCompany)
			checkReference(item.id, "companies", item.data.ownerCompany.id);
		for (const { company } of item.data.companyRelations)
			checkReference(item.id, "companies", company.id);
		checkUnique(
			item.id,
			item.data.companyRelations.map((r) => `${r.company.id}:${r.role}`),
		);
	}
	for (const entry of allEntries) {
		const refs = directReferences(entry);
		for (const [collection, id] of refs)
			checkReference(entry.id, collection, id);
		checkUnique(
			entry.id,
			refs.map(([collection, id]) => `${collection}:${id}`),
		);
		if (entry.data.updated && entry.data.updated < entry.data.date)
			throw new Error(`Updated date predates publication for ${entry.id}.`);
		if (
			!entry.data.draft &&
			entry.data.type === "article" &&
			!entry.body?.trim()
		)
			throw new Error(`Article ${entry.id} needs content.`);
		if (
			!entry.data.draft &&
			entry.data.type === "post" &&
			!entry.body?.trim() &&
			!entry.data.externalUrl
		)
			throw new Error(`Post ${entry.id} needs content or an external URL.`);
	}
	const publicHubs = <T extends Hub>(items: T[]) =>
		items
			.filter((item) => !item.data.draft)
			.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
	const projects = publicHubs(allProjects);
	const companies = publicHubs(allCompanies);
	const ip = publicHubs(allIp);
	const publishedIds = new Map<HubCollection, Set<string>>([
		["projects", new Set(projects.map((item) => item.id))],
		["companies", new Set(companies.map((item) => item.id))],
		["ip", new Set(ip.map((item) => item.id))],
	]);
	const entries = allEntries
		.filter((entry) => isPublishedEntry(entry, publishedIds))
		.sort(compareEntries);
	const journal = entries.filter((entry) => entry.data.type === "article");
	return { projects, companies, ip, entries, journal };
}
export type PublishedContent = Awaited<ReturnType<typeof publishedContent>>;
export function entriesFor(hub: Hub, content: PublishedContent) {
	return relatedEntries(
		content.entries,
		content.projects,
		hub.collection,
		hub.id,
	);
}
export function hubsForEntry(entry: Entry, content: PublishedContent): Hub[] {
	return [...content.projects, ...content.companies, ...content.ip].filter(
		(hub) => entriesFor(hub, content).some((item) => item.id === entry.id),
	);
}
export function relatedHubs(hub: Hub, content: PublishedContent): Hub[] {
	if (hub.collection === "projects") {
		return [
			...content.companies.filter((item) =>
				hub.data.companyRelations.some((r) => r.company.id === item.id),
			),
			...content.ip.filter((item) =>
				hub.data.ipRelations.some((r) => r.ip.id === item.id),
			),
		];
	}
	if (hub.collection === "companies") {
		return [
			...content.projects.filter((item) =>
				item.data.companyRelations.some((r) => r.company.id === hub.id),
			),
			...content.ip.filter(
				(item) =>
					item.data.ownerCompany?.id === hub.id ||
					item.data.companyRelations.some((r) => r.company.id === hub.id),
			),
			...content.companies.filter(
				(item) =>
					item.id === hub.data.parentCompany?.id ||
					item.data.parentCompany?.id === hub.id,
			),
		];
	}
	return [
		...content.projects.filter((item) =>
			item.data.ipRelations.some((r) => r.ip.id === hub.id),
		),
		...content.companies.filter(
			(item) =>
				item.id === hub.data.ownerCompany?.id ||
				hub.data.companyRelations.some((r) => r.company.id === item.id),
		),
	];
}

const companyRoleLabels = {
	"operated-by": { company: "Operator", work: "Operated by this company" },
	"developed-by": { company: "Developer", work: "Developed by this company" },
	"published-by": { company: "Publisher", work: "Published by this company" },
	partner: { company: "Partner", work: "Partner collaboration" },
	licensee: { company: "Licensee", work: "Licensed to this company" },
};

const ipRoleLabels = {
	develops: { ip: "Developed by this project", project: "Develops this IP" },
	uses: { ip: "Used by this project", project: "Uses this IP" },
	adapts: { ip: "Adapted by this project", project: "Adapts this IP" },
};

export function relatedHubRoles(hub: Hub, related: Hub): string[] {
	if (related.collection === "companies" && hub.collection !== "companies") {
		return hub.data.companyRelations
			.filter(({ company }) => company.id === related.id)
			.map(({ role }) => companyRoleLabels[role].company);
	}
	if (hub.collection === "companies" && related.collection !== "companies") {
		return related.data.companyRelations
			.filter(({ company }) => company.id === hub.id)
			.map(({ role }) => companyRoleLabels[role].work);
	}
	if (hub.collection === "projects" && related.collection === "ip") {
		return hub.data.ipRelations
			.filter(({ ip }) => ip.id === related.id)
			.map(({ role }) => ipRoleLabels[role].ip);
	}
	if (hub.collection === "ip" && related.collection === "projects") {
		return related.data.ipRelations
			.filter(({ ip }) => ip.id === hub.id)
			.map(({ role }) => ipRoleLabels[role].project);
	}
	return [];
}

export const formatDate = (date: Date) =>
	new Intl.DateTimeFormat("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	}).format(date);
