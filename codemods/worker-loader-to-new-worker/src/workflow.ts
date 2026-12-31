import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgRoot } from "@codemod.com/jssg-types/main";

import { isTypeScript, mentionsWorkers, migrate } from "./code";
import { Plan } from "./plan";
import { recorded, warn } from "./state";

// Runs once every file has been read.
export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const filename = root.filename();
  if (!mentionsWorkers(root.root(), filename)) return null;
  const plan = new Plan(recorded());
  warn(plan, filename);
  return migrate(root.root(), filename, isTypeScript(filename), plan);
}
