import { isAbsolute, resolve } from "node:path";
import { defineConfig } from "@playwright/test";

const baselineDir = process.env.DESIGN_BASELINE_DIR;
if (baselineDir && (!isAbsolute(baselineDir) || process.env.PREVIEW_URL)) {
	throw new Error(
		"DESIGN_BASELINE_DIR requires an absolute path and isolated fixtures.",
	);
}

export default defineConfig({
	...(baselineDir && {
		// Read approved references; missing PNGs must fail, not create new baselines.
		snapshotPathTemplate: resolve(baselineDir, "{arg}{ext}"),
		updateSnapshots: "none",
	}),
	testDir: "./tests/browser",
	workers: 1,
	timeout: 30000,
	projects: process.env.PREVIEW_URL
		? [{ name: "preview" }]
		: [{ name: "preview" }, { name: "production" }],
	use: {
		browserName: "chromium",
		launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
			? {
					executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
					args: ["--no-sandbox"],
				}
			: {},
		screenshot: "only-on-failure",
	},
});
