import type {} from "@codemod.com/jssg-types/workflow";
import { acquireLock, getState, setState } from "codemod:workflow";

import type { Plan } from "./plan";
import type { WorkerRequest } from "./requests";
import { LOADER, type WorkerRule } from "./rules";

// This stays in the codemod: codemod 2.2 loses the state when a shared package
// reads and writes it.
const STATE_KEY = "webpack-worker-loader:reports";

// What the first steps find in a file.
export interface Report {
  rules: WorkerRule[];
  requests: WorkerRequest[];
  // Why the loader has to stay in it, if it does.
  problem: string | null;
  // Whether it is a package.json with `"type": "commonjs"`, or null when it is
  // another file.
  isCommonJs: boolean | null;
}

export type Reports = Record<string, Report>;

// One spelling for the paths that every step reports.
export function normalize(filename: string): string {
  let path = filename.replaceAll("\\", "/");
  // Windows long-path prefix
  if (path.startsWith("//?/")) path = path.slice(4);
  while (path.startsWith("./")) path = path.slice(2);
  return path;
}

export function record(filename: string, report: Partial<Report>): void {
  const release = acquireLock(STATE_KEY);
  try {
    setState(STATE_KEY, { ...recorded(), [normalize(filename)]: completed(report) });
  } finally {
    release();
  }
}

export function completed(report: Partial<Report>): Report {
  return { rules: [], requests: [], problem: null, isCommonJs: null, ...report };
}

export function recorded(): Reports {
  return getState<Reports>(STATE_KEY) ?? {};
}

// Tells why the loader stays, since one import can keep it in the whole project.
export function warn(plan: Plan, filename: string): void {
  for (const problem of plan.problemsIn(filename)) {
    console.warn(`${LOADER} was kept because of ${normalize(filename)}: ${problem}`);
  }
}
