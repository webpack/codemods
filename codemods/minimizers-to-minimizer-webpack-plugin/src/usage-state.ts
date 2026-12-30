import type {} from "@codemod.com/jssg-types/workflow";
import { type MinimizerUsage, mergeUsages } from "@webpack/minimizer-utils";
import { acquireLock, getState, setState } from "codemod:workflow";

// This stays in the codemod: codemod 2.2 loses the state when a shared package
// reads and writes it.
const STATE_KEY = "webpack-minimizers-to-minimizer:files";

// One spelling for the paths the JavaScript and JSON steps report.
function normalize(filename: string): string {
  let path = filename.replaceAll("\\", "/");
  // Windows long-path prefix
  if (path.startsWith("//?/")) path = path.slice(4);
  while (path.startsWith("./")) path = path.slice(2);
  return path;
}

export function recordFile(filename: string, usage: MinimizerUsage): void {
  if (!usage.migrated.length && !usage.mentioned.length) return;
  const release = acquireLock(STATE_KEY);
  try {
    const files = getState<Record<string, MinimizerUsage>>(STATE_KEY) ?? {};
    files[normalize(filename)] = usage;
    setState(STATE_KEY, files);
  } finally {
    release();
  }
}

// What happened in the files under the manifest's folder, taken together.
export function usageUnder(manifestFilename: string): MinimizerUsage {
  const manifest = normalize(manifestFilename);
  const folder = manifest.slice(0, manifest.lastIndexOf("/") + 1);
  const files = Object.entries(getState<Record<string, MinimizerUsage>>(STATE_KEY) ?? {});
  return mergeUsages(
    files.filter(([filename]) => filename.startsWith(folder)).map(([, usage]) => usage),
  );
}
