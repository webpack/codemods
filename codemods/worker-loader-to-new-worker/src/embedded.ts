import type Html from "@codemod.com/jssg-types/langs/html";
import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { parse } from "codemod:ast-grep";

import { inspect, migrate } from "./code";
import { Plan } from "./plan";
import { type Report, type Reports, recorded, warn } from "./state";

interface Script {
  node: SgNode<Html>;
  // The whitespace before the code.
  start: string;
  code: SgNode<Js>;
  isTs: boolean;
}

// The scripts of a Vue or Svelte file.
function scriptsOf(root: SgRoot<Html>): Script[] {
  return root
    .root()
    .findAll({ rule: { kind: "script_element" } })
    .flatMap((script) => {
      const node = script.children().find((child) => child.is("raw_text"));
      const tag = script.children().find((child) => child.is("start_tag"))?.text() ?? "";
      const isTs = tag.includes('lang="ts') || tag.includes("lang='ts");
      if (!node) return [];
      const text = node.text();
      const code = text.trimStart();
      const start = text.slice(0, text.length - code.length);
      return [{ node, start, code: parse<Js>("typescript", code).root(), isTs }];
    });
}

export function inspectEmbedded(root: SgRoot<Html>): Partial<Report> {
  const reports = scriptsOf(root).map(({ code, isTs }) => inspect(code, root.filename(), isTs));
  return { requests: reports.flatMap((report) => report.requests ?? []) };
}

export function updateEmbedded(root: SgRoot<Html>, reports: Reports): string | null {
  const plan = new Plan(reports);
  const edits = scriptsOf(root).flatMap(({ node, start, code, isTs }) => {
    const text = migrate(code, root.filename(), isTs, plan);
    return text === null ? [] : [node.replace(start + text)];
  });
  return edits.length ? root.root().commitEdits(edits) : null;
}

export default async function transform(root: SgRoot<Html>): Promise<string | null> {
  const reports = recorded();
  warn(new Plan(reports), root.filename());
  return updateEmbedded(root, reports);
}
