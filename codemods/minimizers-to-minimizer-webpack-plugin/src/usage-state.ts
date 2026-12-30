import type {} from "@codemod.com/jssg-types/workflow";
import { acquireLock, getState, setState } from "codemod:workflow";

const STATE_KEY = "webpack-minimizers-to-minimizer:files";

export interface FileUsage {
  // Old packages the file stopped loading.
  migrated: string[];
  // Old packages the file still names.
  mentioned: string[];
  // What each old package installed and the project now has to, with ranges.
  dependencies: Record<string, Record<string, string>>;
}

// One spelling for the paths the JavaScript and JSON steps report.
function normalize(filename: string): string {
  let path = filename.replaceAll("\\", "/");
  // Windows long-path prefix
  if (path.startsWith("//?/")) path = path.slice(4);
  while (path.startsWith("./")) path = path.slice(2);
  return path;
}

export function recordFile(filename: string, usage: FileUsage): void {
  if (!usage.migrated.length && !usage.mentioned.length) return;
  const release = acquireLock(STATE_KEY);
  try {
    const files = getState<Record<string, FileUsage>>(STATE_KEY) ?? {};
    files[normalize(filename)] = usage;
    setState(STATE_KEY, files);
  } finally {
    release();
  }
}

// What happened in the files under the manifest's folder, taken together.
export function usageUnder(manifestFilename: string): FileUsage {
  const manifest = normalize(manifestFilename);
  const folder = manifest.slice(0, manifest.lastIndexOf("/") + 1);
  const files = Object.entries(getState<Record<string, FileUsage>>(STATE_KEY) ?? {})
    .filter(([filename]) => filename.startsWith(folder))
    .map(([, usage]) => usage);
  const dependencies: FileUsage["dependencies"] = {};
  for (const [name, added] of files.flatMap((usage) => Object.entries(usage.dependencies))) {
    dependencies[name] = { ...dependencies[name], ...added };
  }
  return {
    migrated: files.flatMap((usage) => usage.migrated),
    mentioned: files.flatMap((usage) => usage.mentioned),
    dependencies,
  };
}
