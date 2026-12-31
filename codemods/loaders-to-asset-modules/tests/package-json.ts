import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { updateManifest } from "../src/package-json";

const LOADERS = ["file-loader", "url-loader", "raw-loader"];

// Stand in for what the source step records in a real run.
export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  const filename = root.filename();
  if (filename.includes("nothing-migrated")) {
    return updateManifest(root, { migrated: [], mentioned: LOADERS });
  }
  const mentioned = LOADERS.filter((name) => filename.includes(`${name}-still-used`));
  const migrated = filename.includes("only-url-loader") ? ["url-loader"] : LOADERS;
  return updateManifest(root, { migrated, mentioned });
}
