import { pathToFileURL } from "node:url";

const origin = "https://rikardekstam.com";

export const checkpoints = [
	{
		name: "homepage",
		path: "/",
		title: /<title>[^<]*Rikard Ekstam[^<]*In progress[^<]*<\/title>/i,
		content: [/I BUILD STUFF\./i, /href="\/projects\//i],
	},
	{
		name: "Homelab hub",
		path: "/projects/homelab/",
		title: /<title>Homelab[^<]*Rikard Ekstam[^<]*<\/title>/i,
		content: [
			/From the journal/i,
			/href="\/journal\/network-cleanup-before-self-hosting\//i,
		],
	},
	{
		name: "Homelab network article",
		path: "/journal/network-cleanup-before-self-hosting/",
		title:
			/<title>[^<]*I Tested the Network Boundaries Before Adding More Services[^<]*<\/title>/i,
		content: [/\bDNS\b/i, /isolat/i],
	},
];

export async function checkProduction({
	fetchPage = fetch,
	timeout = 10000,
} = {}) {
	return Promise.all(
		checkpoints.map(async ({ name, path, title, content }) => {
			const url = new URL(path, origin);
			const outcome = (result) => ({ name, path, result });
			try {
				const response = await fetchPage(url, {
					method: "GET",
					redirect: "manual",
					signal: AbortSignal.timeout(timeout),
				});
				if (response.status !== 200) {
					await response.body?.cancel();
					return outcome("HTTP " + response.status + " (expected 200)");
				}
				if (
					!/^text\/html(?:\s*;|$)/i.test(
						response.headers.get("content-type") ?? "",
					)
				) {
					await response.body?.cancel();
					return outcome("expected HTML");
				}
				const html = await response.text();
				const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
				if (
					!title.test(html) ||
					!main ||
					!content.every((marker) => marker.test(main))
				) {
					return outcome("missing expected page content");
				}
				return outcome("PASS");
			} catch (error) {
				return outcome(
					error?.name === "TimeoutError"
						? "request timed out"
						: "request failed",
				);
			}
		}),
	);
}

if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const results = await checkProduction();
	for (const { result, name, path } of results) {
		console.log([result, name, path].join(" | "));
	}
	if (results.some(({ result }) => result !== "PASS")) process.exitCode = 1;
}
