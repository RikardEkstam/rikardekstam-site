// Pure helpers: no Astro or browser dependencies; tested with node:test.
export function compareEntries(a, b) {
	return (
		b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id)
	);
}

export function directReferences(entry) {
	return [
		...entry.data.projects.map(({ id }) => ["projects", id]),
		...entry.data.companies.map(({ id }) => ["companies", id]),
		...entry.data.ip.map(({ id }) => ["ip", id]),
	];
}

export function isPublishedEntry(entry, publishedIds) {
	return (
		!entry.data.draft &&
		directReferences(entry).every(([collection, id]) =>
			publishedIds.get(collection)?.has(id),
		)
	);
}

export function relatedEntries(entries, projects, collection, id) {
	const projectById = new Map(projects.map((project) => [project.id, project]));
	const matched = new Map();
	for (const entry of entries) {
		const direct = directReferences(entry).some(
			([type, target]) => type === collection && target === id,
		);
		const derived = entry.data.projects.some(({ id: projectId }) => {
			const project = projectById.get(projectId);
			if (collection === "companies") {
				return project?.data.companyRelations.some(
					(relation) =>
						relation.company.id === id &&
						["operated-by", "developed-by", "published-by"].includes(
							relation.role,
						),
				);
			}
			if (collection === "ip") {
				return project?.data.ipRelations.some(
					(relation) =>
						relation.ip.id === id &&
						["develops", "uses", "adapts"].includes(relation.role),
				);
			}
			return false;
		});
		if (direct || derived) matched.set(entry.id, entry);
	}
	return [...matched.values()].sort(compareEntries);
}

export function entryUrl(entry) {
	const { type, externalUrl, projects } = entry.data;
	if (type === "article") return `/journal/${entry.id}/`;
	if (type === "video" || type === "short") {
		if (!externalUrl) throw new Error(`Missing external URL for ${entry.id}`);
		return externalUrl;
	}
	if (projects.length) return `/projects/${projects[0].id}/#update-${entry.id}`;
	return `/updates/${entry.id}/`;
}
