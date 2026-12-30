import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { updateManifest } from "../src/package-json";
import { MINIMIZERS, OLD_PACKAGES, TERSER_PACKAGE } from "../src/packages";

// Stand in for what the source step records in a real run: every plugin used
// with its default minifier, except in the `lightning` cases.
export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  const filename = root.filename();
  const isTerserOnly = !["css-", "html-", "image-"].some((kind) => filename.includes(kind));
  const packages = isTerserOnly ? [TERSER_PACKAGE] : OLD_PACKAGES;
  const defaults = MINIMIZERS.map(({ packageName, minify, dependencies }) => [
    packageName,
    minify ? dependencies[minify] : {},
  ]);
  return updateManifest(root, {
    migrated: filename.includes("not-migrated") ? [] : packages,
    mentioned: filename.includes("still-used") ? packages : [],
    loadsMinimizer: !filename.includes("not-migrated"),
    dependencies: filename.includes("lightning") ? {} : Object.fromEntries(defaults),
  });
}
