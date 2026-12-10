import type { Entry } from "./content";
import { entryUrl } from "./hub-relations.mjs";

export function selectHubEntries(
	references: readonly { id: string }[],
	entries: readonly Entry[],
) {
	// Only the already published entries related to this hub are eligible.
	const byId = new Map(entries.map((entry) => [entry.id, entry]));
	return [...new Set(references.map(({ id }) => id))].flatMap(
		(id) => byId.get(id) ?? [],
	);
}

export const hubJournalAnchor = (entry: Entry) => `update-${entry.id}`;

export function hubFeaturedHref(entry: Entry) {
	// An inline post stays on this hub; entryUrl still owns the global route.
	return entry.data.type === "post"
		? `#${hubJournalAnchor(entry)}`
		: entryUrl(entry);
}

export const hasInlineUpdate = (entry: Entry) =>
	entry.data.type === "post" && Boolean(entry.body?.trim());
