import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { CSS_MINIMIZER } from "@webpack/minimizer-utils";
import { updateManifest } from "../src/remove-dependencies";

// Stand in for what the source step records in a real run: uses moved to
// webpack's own minifier, or to `minimizer-webpack-plugin` in `general` cases.
export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  const filename = root.filename();
  const { packageName, dependencies } = CSS_MINIMIZER;
  const isStillUsed = filename.includes("minimizer-still-used");
  const loadsMinimizer = filename.includes("minimizer-general");
  return updateManifest(root, {
    migrated: isStillUsed ? [] : [packageName],
    mentioned: isStillUsed ? [packageName] : [],
    loadsMinimizer,
    dependencies: loadsMinimizer ? { [packageName]: dependencies.cssnanoMinify } : {},
  });
}
