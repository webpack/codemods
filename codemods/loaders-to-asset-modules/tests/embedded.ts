import type Html from "@codemod.com/jssg-types/langs/html";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { updateEmbedded } from "../src/embedded";
import { RULES } from "./sources";

export default async function transform(root: SgRoot<Html>): Promise<string | null> {
  // The test runner only takes `.html` files for this language.
  return updateEmbedded(root, RULES, root.filename().includes("markdown")).output;
}
