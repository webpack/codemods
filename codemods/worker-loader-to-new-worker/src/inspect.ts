import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgRoot } from "@codemod.com/jssg-types/main";

import { inspect, isTypeScript, mentionsWorkers } from "./code";
import { record } from "./state";

// Changes nothing: a file can come before the configuration with its rule.
export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const filename = root.filename();
  if (!mentionsWorkers(root.root(), filename)) return null;
  const report = inspect(root.root(), filename, isTypeScript(filename));
  if (report.rules?.length || report.requests?.length || report.problem) record(filename, report);
  return null;
}
