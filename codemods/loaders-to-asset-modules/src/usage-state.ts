import type {} from "@codemod.com/jssg-types/workflow";
import { acquireLock, getState, setState } from "codemod:workflow";

import type { FileRule } from "./file-rules";

// This stays in the codemod: codemod 2.2 loses the state when a shared package
// reads and writes it.
const STATE_KEY = "webpack-asset-modules:usage";
const RULES_KEY = "webpack-asset-modules:rules";

interface FileUsage {
  // Loaders this run replaced in the file.
  migrated: string[];
  // Loaders the resulting file still mentions.
  mentioned: string[];
}

// One spelling for the paths the JavaScript and JSON steps report.
function normalize(filename: string): string {
  let path = filename.replaceAll("\\", "/");
  // Windows long-path prefix
  if (path.startsWith("//?/")) path = path.slice(4);
  while (path.startsWith("./")) path = path.slice(2);
  return path;
}

export function recordUsage(filename: string, usage: FileUsage): void {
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
  return {
    migrated: files.flatMap((usage) => usage.migrated),
    mentioned: files.flatMap((usage) => usage.mentioned),
  };
}

export function recordRules(rules: FileRule[]): void {
  if (!rules.length) return;
  const release = acquireLock(RULES_KEY);
  try {
    setState(RULES_KEY, [...(getState<FileRule[]>(RULES_KEY) ?? []), ...rules]);
  } finally {
    release();
  }
}

// The rules of every configuration in the run.
export function recordedRules(): FileRule[] {
  return getState<FileRule[]>(RULES_KEY) ?? [];
}
