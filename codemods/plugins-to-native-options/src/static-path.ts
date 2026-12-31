import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import { staticString } from "@webpack/codemod-utils";

import { membersOf } from "./plugin-calls";

export const ABSOLUTE_FOLDER: Rule<Js> = {
  any: [
    { pattern: "__dirname" },
    { pattern: "import.meta.dirname" },
    { pattern: "process.cwd()" },
  ],
};

const PATH_CALL: Rule<Js> = {
  any: [
    { pattern: "path.resolve($$$ARGS)" },
    { pattern: "path.join($$$ARGS)" },
    { pattern: "resolve($$$ARGS)" },
    { pattern: "join($$$ARGS)" },
  ],
};

export interface StaticPath {
  // Source of the folder the path starts from, empty for a plain string.
  root: string;
  path: string;
}

// `a/./b//c` → `a/b/c`, keeping a trailing slash. Null when it holds a `..`.
export function normalizePath(path: string): string | null {
  const parts = path.split("/").filter((part) => part !== "" && part !== ".");
  if (parts.includes("..")) return null;
  return parts.join("/") + (path.endsWith("/") && parts.length ? "/" : "");
}

// Read a path written as a string, or as strings joined to a known folder.
export function readStaticPath(node: SgNode<Js>): StaticPath | null {
  const literal = staticString(node);
  if (literal !== null) return { root: "", path: literal };
  if (node.matches({ rule: ABSOLUTE_FOLDER })) return { root: node.text(), path: "" };
  let parts: SgNode<Js>[] = [];
  if (node.matches({ rule: PATH_CALL })) {
    const args = node.field("arguments");
    parts = args ? membersOf(args) : [];
  } else if (node.matches({ rule: { pattern: "$LEFT + $RIGHT" } })) {
    parts = membersOf(node);
  }
  const [folder, ...rest] = parts;
  if (!folder?.matches({ rule: ABSOLUTE_FOLDER })) return null;
  const segments = rest.map((part) => staticString(part));
  // An absolute argument would make `path.resolve` start over.
  const isCall = node.is("call_expression");
  if (segments.some((segment) => segment === null || (isCall && segment.startsWith("/")))) {
    return null;
  }
  return { root: folder.text(), path: segments.join("/") };
}

// A path relative to `output.path`, or null when that isn't known.
export function relativeToOutput(target: StaticPath, output: StaticPath | null): string | null {
  if (target.root === "") return target.path.startsWith("/") ? null : normalizePath(target.path);
  if (output?.root !== target.root) return null;
  const path = normalizePath(target.path);
  const folder = normalizePath(`${output.path}/`);
  if (path === null || folder === null) return null;
  if (`${path}/` === folder || path === folder) return "";
  return path.startsWith(folder) ? path.slice(folder.length) : null;
}
