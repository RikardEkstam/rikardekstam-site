import type { CollectionEntry } from "astro:content";
type Entry = CollectionEntry<"entries">;
type HubCollection = "projects" | "companies" | "ip";
export function compareEntries(a: Entry, b: Entry): number;
export function directReferences(entry: Entry): [HubCollection, string][];
export function isPublishedEntry(entry: Entry, publishedIds: Map<HubCollection, Set<string>>): boolean;
export function relatedEntries(entries: Entry[], projects: CollectionEntry<"projects">[], collection: HubCollection, id: string): Entry[];
export function entryUrl(entry: Entry): string;
