import type Html from "@codemod.com/jssg-types/langs/html";
import type { SgRoot } from "@codemod.com/jssg-types/main";

import { inspectEmbedded } from "./embedded";
import { record } from "./state";

export default async function transform(root: SgRoot<Html>): Promise<string | null> {
  const report = inspectEmbedded(root);
  if (report.requests?.length) record(root.filename(), report);
  return null;
}
