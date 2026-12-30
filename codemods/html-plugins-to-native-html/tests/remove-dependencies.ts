import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { HTML_MINIMIZER, type MinimizerUsage } from "@webpack/minimizer-utils";
import { removeUnusedDependencies } from "../src/remove-dependencies";

const { packageName, dependencies } = HTML_MINIMIZER;
const NO_MINIMIZER: MinimizerUsage = {
  migrated: [],
  mentioned: [],
  loadsMinimizer: false,
  dependencies: {},
};
const MOVED_MINIMIZER: MinimizerUsage = {
  migrated: [packageName],
  mentioned: [],
  loadsMinimizer: true,
  dependencies: { [packageName]: dependencies.htmlMinifierTerser },
};

// Simulate absent, partial, and completed reference scans. The workflow
// integration tests cover collecting those references across source files.
export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  const filename = root.filename();
  const minimizers = filename.includes("html-minimizer") ? MOVED_MINIMIZER : NO_MINIMIZER;
  if (filename.includes("missing-scan")) return removeUnusedDependencies(root, null, minimizers);
  const remaining = filename.includes("source-reference") ? new Set(["html-loader"]) : new Set<string>();
  return removeUnusedDependencies(root, remaining, minimizers);
}
