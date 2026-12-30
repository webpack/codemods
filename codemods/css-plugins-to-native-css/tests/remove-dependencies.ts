import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { removeDependencies } from "../src/remove-dependencies";

// Stand in for what the source step records in a real run.
export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return removeDependencies(root, !root.filename().includes("minimizer-still-used"));
}
