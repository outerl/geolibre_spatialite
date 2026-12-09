// SPDX-License-Identifier: LGPL-2.1-or-later
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import type { Plugin } from "vite";
import { readNativeArtifacts } from "./native-artifacts.ts";

/**
 * How a build gets native SpatiaLite: "bundled" imports it into the bundle, "asset" ships it beside the entry as
 * `spatialite.js` for the GeoLibre entry to load on first use, and "none" leaves it out (source unit tests and the
 * GeoLibre worker, which receives the runtime's URL instead).
 */
export function nativeSpatialitePlugin(options: { runtime?: "bundled" | "asset" | "none" } = {}): Plugin {
  const id = "virtual:spatialite-native";
  const runtime = options.runtime ?? "bundled";
  const directory = resolve(process.cwd(), "src/wasm");
  return {
    name: "native-spatialite-runtime",
    enforce: "pre",
    resolveId(source) { return source === id ? `\0${id}` : null; },
    load(source) {
      if (source !== `\0${id}`) return null;
      if (runtime !== "bundled") return "export default null;";
      readNativeArtifacts(directory);
      const entry = resolve(directory, "spatialite.js").replace(/\\/g, "/");
      return `export { default } from ${JSON.stringify(entry)};`;
    },
    generateBundle() {
      if (runtime !== "asset") return;
      readNativeArtifacts(directory);
      this.emitFile({ type: "asset", fileName: "spatialite.js", source: readFileSync(resolve(directory, "spatialite.js")) });
    },
  };
}
