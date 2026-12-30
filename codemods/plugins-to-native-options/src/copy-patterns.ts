import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import { parse } from "codemod:ast-grep";
import { ConfigEditor, findPair, keyName, staticString } from "@webpack/codemod-utils";

import {
  definesProperty,
  hasSpread,
  membersOf,
  propertyIndent,
  unwrapExpression,
} from "./plugin-calls";
import { type StaticPath, normalizePath, readStaticPath } from "./static-path";

export interface CopyPatterns {
  // Source of the array for `output.copy`.
  text: string;
  // Whether a pattern allowed matching no file.
  allowsMissing: boolean;
}

const KEPT_OPTIONS = ["context", "from", "globOptions", "info", "to", "transform"];
const DROPPED_OPTIONS = ["force", "noErrorOnMissing", "toType"];
const FUNCTION: Rule<Js> = { any: [{ kind: "arrow_function" }, { kind: "function_expression" }] };

// How the plugin reads `from`. A glob keeps its folders in the copied names, a
// plain path doesn't. Null when it can't be told, or webpack globs differently.
function kindOfFrom(from: string): "glob" | "path" | null {
  const isGlob = ["*", "?", "{"].some((character) => from.includes(character));
  if (from.startsWith("!") || ["(", "\\"].some((character) => from.includes(character))) return null;
  if (!isGlob) return from.includes("[") ? null : "path";
  // The plugin also copies what is inside a folder the glob matches.
  const last = from.slice(from.lastIndexOf("/") + 1);
  return last.endsWith("*") || last.includes(".") ? "glob" : null;
}

// Same rule as the plugin's own detection of `toType`.
function kindOfTo(to: string): "dir" | "file" | "template" {
  if (to.includes("[")) return "template";
  const base = to.slice(to.lastIndexOf("/") + 1);
  return base.lastIndexOf(".") > 0 ? "file" : "dir";
}

// `to` relative to `output.path`, or null when that isn't known.
function relativeToOutput(to: StaticPath, output: StaticPath | null): string | null {
  if (to.root === "") return to.path.startsWith("/") ? null : normalizePath(to.path);
  if (output?.root !== to.root) return null;
  const path = normalizePath(to.path);
  const folder = normalizePath(`${output.path}/`);
  if (path === null || folder === null) return null;
  if (`${path}/` === folder || path === folder) return "";
  return path.startsWith(folder) ? path.slice(folder.length) : null;
}

// One pattern being rewritten: `set` and `drop` report what changes in it.
class PatternRewriter {
  private readonly changes = new Map<string, string | null>();
  private readonly editor: ConfigEditor;
  private readonly node: SgNode<Js>;

  constructor(editor: ConfigEditor, node: SgNode<Js>) {
    this.editor = editor;
    this.node = node;
  }

  set(name: string, property: string): void {
    this.changes.set(name, property);
  }

  drop(name: string): void {
    this.changes.set(name, null);
  }

  apply(): void {
    const from = findPair(this.node, "from");
    if (!from) return;
    const added = new Map(this.changes);
    for (const member of membersOf(this.node)) {
      const name = member.is("method_definition")
        ? (member.field("name")?.text() ?? "")
        : (keyName(member) ?? "");
      if (name === "from" || !added.has(name)) continue;
      const property = added.get(name);
      if (property) this.editor.replace(member, property);
      else this.editor.markForRemoval(member);
      added.delete(name);
    }
    const properties = [added.get("from") ?? from.text()];
    added.delete("from");
    for (const property of added.values()) if (property) properties.push(property);
    const indent = propertyIndent(this.editor, from);
    this.editor.replace(from, properties.join(indent === null ? ", " : `,\n${indent}`));
  }
}

function isBoolean(node: SgNode<Js> | undefined, value: boolean): boolean {
  return node?.text() === String(value);
}

// Handle `from`, `context` and `globOptions`, which decide the copied files and
// the folder their names are relative to.
function rewriteSource(options: Map<string, SgNode<Js>>, rewriter: PatternRewriter): "glob" | "path" | null {
  const from = options.get("from");
  const fromPath = from && readStaticPath(from);
  if (!from || !fromPath) return null;
  const kind = kindOfFrom(fromPath.path);
  if (!kind) return null;

  const globOptions = options.get("globOptions");
  const kept: string[] = [];
  if (globOptions) {
    if (!globOptions.is("object") || hasSpread(globOptions)) return null;
    for (const member of membersOf(globOptions)) {
      const value = member.is("pair") ? member.field("value") : null;
      const name = keyName(member);
      if (!value) return null;
      if (name === "ignore") {
        const globs = unwrapExpression(value);
        if (!globs.is("array")) return null;
        const readable = membersOf(globs).every((glob) => {
          const text = staticString(glob);
          return text === null
            ? readStaticPath(glob) !== null
            : !text.startsWith("!") && !text.includes("(");
        });
        if (!readable) return null;
        kept.push(member.text());
      } else if (name === "dot") {
        kept.push(member.text());
      } else if (name === "caseSensitiveMatch") {
        kept.push(`caseSensitive: ${value.text()}`);
      } else if (name !== "followSymbolicLinks" || !isBoolean(value, true)) {
        return null;
      }
    }
  }

  const context = options.get("context");
  if (kind === "glob") {
    // webpack names the copies from the folder the glob starts in, unless there
    // is a `context`, and includes dotfiles.
    if (!context) rewriter.set("context", 'context: "."');
    if (!globOptions || !definesProperty(globOptions, "dot")) kept.push("dot: false");
    rewriter.set("globOptions", `globOptions: { ${kept.join(", ")} }`);
    return kind;
  }

  if (globOptions) {
    if (kept.length) rewriter.set("globOptions", `globOptions: { ${kept.join(", ")} }`);
    else rewriter.drop("globOptions");
  }
  if (context) {
    // With a `context`, webpack would keep the folder in the copied names, so
    // it has to move into `from`. `ignore` is relative to it as well.
    if (globOptions && definesProperty(globOptions, "ignore")) return null;
    if (fromPath.root === "" && !fromPath.path.startsWith("/")) {
      const folder = readStaticPath(context);
      if (!folder) return null;
      if (folder.root === "") {
        const slash = folder.path.endsWith("/") ? "" : "/";
        rewriter.set("from", `from: ${JSON.stringify(folder.path + slash + fromPath.path)}`);
      } else {
        const args = context.is("call_expression") ? context.field("arguments") : null;
        if (!args) return null;
        const joined = [...membersOf(args), from].map((arg) => arg.text()).join(", ");
        rewriter.set("from", `from: ${context.field("function")?.text()}(${joined})`);
      }
    }
    rewriter.drop("context");
  }
  return kind;
}

// `to` is only a folder in webpack: names and templates go to `filename`.
function rewriteDestination(
  options: Map<string, SgNode<Js>>,
  kind: "glob" | "path",
  outputPath: StaticPath | null,
  rewriter: PatternRewriter,
): boolean {
  const toType = options.get("toType");
  const type = toType ? staticString(toType) : null;
  if (toType && type !== "dir" && type !== "file" && type !== "template") return false;
  rewriter.drop("toType");
  const to = options.get("to");
  if (!to) return true;
  const toPath = readStaticPath(to);
  const path = toPath && relativeToOutput(toPath, outputPath);
  if (!toPath || path === null || path.includes("\\")) return false;
  const resolved = type ?? kindOfTo(toPath.path);
  if (resolved === "dir") {
    if (path === "") rewriter.drop("to");
    else if (toPath.root !== "") rewriter.set("to", `to: ${JSON.stringify(path)}`);
    return true;
  }
  // Only the first of several files would keep a fixed name.
  if (path === "" || (resolved === "file" && (kind === "glob" || path.includes("[")))) return false;
  const text = toPath.path === path ? to.text() : JSON.stringify(path);
  rewriter.set("to", `filename: ${text}`);
  return true;
}

// webpack caches what a transform returns unless told otherwise, the plugin
// only when asked to.
function rewriteTransform(node: SgNode<Js>, rewriter: PatternRewriter): boolean {
  if (node.is("method_definition")) {
    const name = node.field("name");
    const [first] = node.children();
    if (!name || !first || ["get", "set", "*"].includes(first.text())) return false;
    const start = node.range().start.index;
    const text = node.text();
    const before = text.slice(0, name.range().start.index - start);
    const after = text.slice(name.range().end.index - start);
    if (before.includes("*")) return false;
    rewriter.set("transform", `transform: { ${before}transformer${after}, cache: false }`);
    return true;
  }
  if (node.matches({ rule: FUNCTION })) {
    rewriter.set("transform", `transform: { transformer: ${node.text()}, cache: false }`);
    return true;
  }
  if (!node.is("object") || hasSpread(node) || !definesProperty(node, "transformer")) return false;
  const cache = findPair(node, "cache")?.field("value");
  if (cache) return isBoolean(cache, true) || isBoolean(cache, false);
  if (definesProperty(node, "cache")) return false;
  const members = membersOf(node).map((member) => member.text());
  rewriter.set("transform", `transform: { ${members.join(", ")}, cache: false }`);
  return true;
}

// A pattern's options by name; a `transform() {}` method stands for its value.
function readPattern(pattern: SgNode<Js>): Map<string, SgNode<Js>> | null {
  const options = new Map<string, SgNode<Js>>();
  for (const member of membersOf(pattern)) {
    if (member.is("method_definition")) {
      if (member.field("name")?.text() !== "transform") return null;
      options.set("transform", member);
      continue;
    }
    const value = member.is("pair") ? member.field("value") : null;
    const name = keyName(member);
    if (!value || !name || ![...KEPT_OPTIONS, ...DROPPED_OPTIONS].includes(name)) return null;
    options.set(name, unwrapExpression(value));
  }
  return options;
}

// Rewrite the plugin's `patterns` for `output.copy`, or null when one of them
// has no equivalent. Works on a copy of the array's source, so the file is only
// edited once every pattern is known to be fine.
export function rewritePatterns(
  patterns: SgNode<Js>,
  outputPath: StaticPath | null,
): CopyPatterns | null {
  const editor = new ConfigEditor(parse<Js>("typescript", patterns.text()).root());
  const array = editor.rootNode.find({ rule: { kind: "array" } });
  if (!array) return null;
  let allowsMissing = false;
  for (const element of membersOf(array)) {
    const pattern = unwrapExpression(element);
    const path = staticString(pattern);
    if (path !== null) {
      const kind = kindOfFrom(path);
      if (!kind) return null;
      if (kind === "glob") {
        editor.replace(
          element,
          `{ from: ${pattern.text()}, context: ".", globOptions: { dot: false } }`,
        );
      }
      continue;
    }
    const options = pattern.is("object") ? readPattern(pattern) : null;
    if (!options) return null;
    const rewriter = new PatternRewriter(editor, pattern);

    const kind = rewriteSource(options, rewriter);
    if (!kind || !rewriteDestination(options, kind, outputPath, rewriter)) return null;

    const transform = options.get("transform");
    if (transform && !rewriteTransform(transform, rewriter)) return null;
    // A function gets other arguments in webpack.
    if (options.has("info") && !options.get("info")?.is("object")) return null;

    if (options.has("force") && !isBoolean(options.get("force"), false)) return null;
    rewriter.drop("force");
    const missing = options.get("noErrorOnMissing");
    if (missing && !isBoolean(missing, true) && !isBoolean(missing, false)) return null;
    allowsMissing ||= isBoolean(missing, true);
    rewriter.drop("noErrorOnMissing");
    rewriter.apply();
  }
  editor.finalizeRemovals();
  return { text: editor.hasEdits ? editor.commit() : patterns.text(), allowsMissing };
}
