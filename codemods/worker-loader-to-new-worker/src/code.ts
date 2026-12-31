import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { ConfigEditor } from "@webpack/codemod-utils";

import type { Plan } from "./plan";
import { attempt } from "./problem";
import { findRequests } from "./requests";
import { findRules } from "./rules";
import type { Report } from "./state";

export function isTypeScript(filename: string): boolean {
  return [".ts", ".mts", ".cts", ".tsx"].some((extension) => filename.endsWith(extension));
}

// Most files have nothing to do with workers.
export function mentionsWorkers(rootNode: SgNode<Js>): boolean {
  return rootNode.text().toLowerCase().includes("worker");
}

// What the file has to do with the loader.
export function inspect(rootNode: SgNode<Js>, filename: string, isTs: boolean): Partial<Report> {
  const { result: rules, problem } = attempt(() => findRules(rootNode));
  return {
    rules: rules?.map(({ rule }) => rule) ?? [],
    requests: findRequests(rootNode, filename, isTs).map(({ request }) => request),
    problem,
  };
}

export function migrate(
  rootNode: SgNode<Js>,
  filename: string,
  isTs: boolean,
  plan: Plan,
): string | null {
  const editor = new ConfigEditor(rootNode);
  if (plan.migratesRules) for (const { remove } of findRules(rootNode)) remove(editor);
  editor.finalizeRemovals();
  for (const { request, migrate: apply } of findRequests(rootNode, filename, isTs)) {
    if (plan.migrates(request, filename)) apply(editor, plan.ruleOf(request));
  }
  // Removing the first imports can leave blank lines.
  return editor.hasEdits ? editor.commit().trimStart() : null;
}
