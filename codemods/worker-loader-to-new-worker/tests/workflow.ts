import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgRoot } from "@codemod.com/jssg-types/main";

import { inspect, isTypeScript, migrate } from "../src/code";
import { Plan } from "../src/plan";
import type { WorkerRule } from "../src/rules";
import { completed } from "../src/state";

export const RULE: WorkerRule = {
  test: [{ source: "\\.worker\\.(js|ts)$", flags: "" }],
  exclude: [],
  folders: [],
  isInlined: false,
  isEsModule: true,
  constructorName: "Worker",
  constructorOptions: null,
};
const REQUEST = {
  text: "./main.worker.js",
  path: "/src/main.worker.js",
  isRelative: true,
  isInline: false,
  problem: null,
  isInModule: true,
};

// A run on a project with this file, and with a rule or an import when the file
// has none.
export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const filename = root.filename();
  const isTs = isTypeScript(filename);
  const report = completed(inspect(root.root(), filename, isTs));
  const isConfig = report.rules.length > 0 || report.problem !== null;
  const hasRule = isConfig || filename.includes("inline");
  const plan = new Plan({
    [filename]: report,
    "other.js": completed({
      rules: hasRule ? [] : [RULE],
      requests: isConfig && !filename.includes("unused") 
        ? [filename.includes("config-include") ? { ...REQUEST, path: "/src/workers/a.js" } : REQUEST]
        : [],
    }),
    "package.json": completed({ isCommonJs: filename.includes("commonjs-package") }),
  });
  return migrate(root.root(), filename, isTs, plan);
}
