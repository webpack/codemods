import type Html from "@codemod.com/jssg-types/langs/html";
import type { SgRoot } from "@codemod.com/jssg-types/main";

import { inspectEmbedded, updateEmbedded } from "../src/embedded";
import { completed } from "../src/state";
import { RULE } from "./workflow";

export default async function transform(root: SgRoot<Html>): Promise<string | null> {
  return updateEmbedded(root, {
    [root.filename()]: completed(inspectEmbedded(root)),
    "webpack.config.js": completed({ rules: [RULE] }),
  });
}
