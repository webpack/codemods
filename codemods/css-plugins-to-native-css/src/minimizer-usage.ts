import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import type {} from "@codemod.com/jssg-types/workflow";
import { parse } from "codemod:ast-grep";
import { acquireLock, getState, setState } from "codemod:workflow";

import { MINIMIZER_MODULE } from "./minification";

// Whether each file that used the plugin still does. This stays in the codemod:
// codemod 2.2 loses the state when a shared package reads and writes it.
const STATE_KEY = "webpack-native-css:minimizer";

// One spelling for the paths the JavaScript and JSON steps report.
function normalize(filename: string): string {
  let path = filename.replaceAll("\\", "/");
  // Windows long-path prefix
  if (path.startsWith("//?/")) path = path.slice(4);
  while (path.startsWith("./")) path = path.slice(2);
  return path;
}

// Any string naming the package counts, and so does code that doesn't parse.
function mentionsMinimizer(rootNode: SgNode<Js>): boolean {
  const kinds = ["string_fragment", "ERROR"].map((kind) => ({ kind }) as Rule<Js>);
  return rootNode
    .findAll({ rule: { any: kinds } })
    .some((node) => node.text().includes(MINIMIZER_MODULE));
}

// `result` is the migrated source, or null when the file didn't change.
export function recordMinimizerUsage(
  filename: string,
  rootNode: SgNode<Js>,
  result: string | null,
): void {
  if (!mentionsMinimizer(rootNode)) return;
  const language = filename.endsWith(".jsx") || filename.endsWith(".tsx") ? "tsx" : "typescript";
  const isStillUsed = result === null || mentionsMinimizer(parse<Js>(language, result).root());
  const release = acquireLock(STATE_KEY);
  try {
    const files = getState<Record<string, boolean>>(STATE_KEY) ?? {};
    files[normalize(filename)] = isStillUsed;
    setState(STATE_KEY, files);
  } finally {
    release();
  }
}

// Whether the migration removed every use in the files under the manifest's
// folder. Without any use to begin with, the package may be there for others.
export function isMinimizerReplaced(manifestFilename: string): boolean {
  const manifest = normalize(manifestFilename);
  const folder = manifest.slice(0, manifest.lastIndexOf("/") + 1);
  const files = Object.entries(getState<Record<string, boolean>>(STATE_KEY) ?? {}).filter(
    ([filename]) => filename.startsWith(folder),
  );
  return files.length > 0 && files.every(([, isStillUsed]) => !isStillUsed);
}
