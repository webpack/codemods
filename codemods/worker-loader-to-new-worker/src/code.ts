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
export function mentionsWorkers(rootNode: SgNode<Js>, filename: string): boolean {
  return `${filename}${rootNode.text()}`.toLowerCase().includes("worker");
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
  const rules = plan.migratesRules ? findRules(rootNode) : [];
  const named = rules.find((rule) => rule.filename);
  for (const rule of rules) rule.remove(editor, rule === named ? rule.filename : null);
  editor.finalizeRemovals();
  for (const binding of rules.flatMap((rule) => rule.bindings)) editor.removeBindingIfUnused(binding);
  for (const { request, migrate: apply } of findRequests(rootNode, filename, isTs)) {
    if (plan.migrates(request, filename)) apply(editor, plan.ruleOf(request));
  }
  // Removing the first imports can leave blank lines.
  return editor.hasEdits ? editor.commit().trimStart() : null;
}
