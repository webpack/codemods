import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Edit, SgNode } from "@codemod.com/jssg-types/main";

import {
  type Range,
  findPair,
  isInsideAny,
  keyName,
  lineIndent,
  namedChildren,
  rangeOf,
  unquote,
} from "./ast";
import type { ModuleBinding } from "./imports";
import { indexAt, lineStart } from "./positions";

export * from "./ast";
export * from "./imports";
export * from "./positions";
export * from "./syntax";
export * from "./webpack-version";

// ---------- webpack config helpers ----------

// Loader name behind a `use` entry: a plain string, `require.resolve("...")`,
// `import.meta.resolve("...")`, or `{ loader: <one of those> }`.
export function loaderNameOf(node: SgNode<Js>): string | null {
  if (node.kind() === "string") return unquote(node.text());
  if (node.kind() === "call_expression") {
    const callee = node.field("function");
    const receiver = callee?.kind() === "member_expression" ? callee.field("object")?.text() : null;
    if (
      !callee ||
      (receiver !== "require" && receiver !== "import.meta") ||
      callee.field("property")?.text() !== "resolve"
    ) {
      return null;
    }
    const argumentsNode = node.field("arguments");
    const args = argumentsNode ? namedChildren(argumentsNode) : [];
    return args.length === 1 && args[0].kind() === "string" ? unquote(args[0].text()) : null;
  }
  if (node.kind() !== "object") return null;
  const loaderValue = findPair(node, "loader")?.field("value");
  return loaderValue ? loaderNameOf(loaderValue) : null;
}

// Whether the rule claims one of the sample resource paths — used to know if it
// disables an `experiments.*: "auto"` default. Unreadable conditions count as
// matching, to be safe.
export function ruleMatchesFiles(ruleObject: SgNode<Js>, sampleFiles: string[]): boolean {
  const testValue = findPair(ruleObject, "test")?.field("value");
  if (!testValue) return true;
  if (testValue.kind() !== "regex") return true;
  const pattern = testValue.field("pattern");
  if (!pattern) return true;
  try {
    const regex = new RegExp(pattern.text(), testValue.field("flags")?.text() ?? "");
    return sampleFiles.some((file) => regex.test(file));
  } catch {
    return true;
  }
}

// The enclosing webpack config object: nearest ancestor holding a `module` pair.
export function findConfigObjectFor(node: SgNode<Js>): SgNode<Js> | null {
  let current = node.parent();
  while (current) {
    if (current.kind() === "pair" && keyName(current) === "module") {
      const parent = current.parent();
      if (parent && parent.kind() === "object") return parent;
    }
    current = current.parent();
  }
  return null;
}

// ---------- edit collection ----------

// Accumulates edits over one config file: text removals grouped per parent
// container (so sibling removals never overlap), brace-aware property
// insertion, and unused-import cleanup.
export class ConfigEditor {
  readonly rootNode: SgNode<Js>;
  readonly source: string;

  private readonly edits: Edit[] = [];
  private readonly editedRanges: Range[] = [];
  private readonly pendingRemovals = new Map<
    number,
    { parent: SgNode<Js>; removed: Set<number> }
  >();
  // Fully-emptied objects that must keep their braces open for new properties.
  private readonly keepOpenTargets = new Set<number>();
  private identifierNodes: SgNode<Js>[] | null = null;

  // Line ending of the source file; generated text must use it too.
  readonly eol: string;

  constructor(rootNode: SgNode<Js>) {
    this.rootNode = rootNode;
    this.source = rootNode.text();
    this.eol = this.source.includes("\r\n") ? "\r\n" : "\n";
  }

  get hasEdits(): boolean {
    return this.edits.length > 0;
  }

  // Whether any edit or pending removal has been registered so far.
  get hasWork(): boolean {
    return this.edits.length > 0 || this.pendingRemovals.size > 0;
  }

  addEdit(edit: Edit): void {
    this.edits.push(edit);
  }

  insertAfter(node: SgNode<Js>, text: string): void {
    const position = node.range().end.index;
    this.edits.push({ startPos: position, endPos: position, insertedText: this.toSourceEol(text) });
  }

  // Generated text may mix "\n" with source fragments that already carry the
  // file's EOL — normalize both so the conversion never doubles a "\r".
  private toSourceEol(text: string): string {
    return text.replace(/\r?\n/g, this.eol);
  }

  replace(node: SgNode<Js>, text: string): void {
    this.edits.push(node.replace(this.toSourceEol(text)));
    this.editedRanges.push(rangeOf(node));
  }

  removeText(range: Range): void {
    this.edits.push({ startPos: range.start, endPos: range.end, insertedText: "" });
    this.editedRanges.push(range);
  }

  markForRemoval(node: SgNode<Js>): void {
    const parent = node.parent();
    if (!parent) return;
    const key = parent.range().start.index;
    let group = this.pendingRemovals.get(key);
    if (!group) {
      group = { parent, removed: new Set() };
      this.pendingRemovals.set(key, group);
    }
    group.removed.add(node.range().start.index);
  }

  keepBracesOpen(objectNode: SgNode<Js>): void {
    this.keepOpenTargets.add(objectNode.range().start.index);
  }

  finalizeRemovals(): void {
    for (const { parent, removed } of this.pendingRemovals.values()) {
      const children = namedChildren(parent);
      if (children.every((child) => removed.has(child.range().start.index))) {
        this.clearContainer(parent, children);
        continue;
      }
      this.removeChildRuns(children, removed);
    }
  }

  // Insert properties into an object, matching its layout. They go right after
  // the opening brace — except when the object contains spreads, where a later
  // spread could override them: then they go after the last property instead.
  insertIntoObject(
    objectNode: SgNode<Js>,
    buildProperties: (indent: string, indentUnit: string) => string[],
  ): void {
    const properties = namedChildren(objectNode);
    const multiline = objectNode.text().includes("\n") && properties.length > 0;
    const indent = multiline ? lineIndent(this.source, properties[0].range().start.index) : "";
    // One indentation step: the first property's indent minus the object's own.
    const objectIndent = lineIndent(this.source, objectNode.range().start.index);
    const indentUnit = indent.slice(objectIndent.length) || (indent.includes("\t") ? "\t" : "  ");
    const built = buildProperties(indent, indentUnit);
    const hasSpread = properties.some((property) => property.kind() === "spread_element");
    let insertAt: number;
    let insertedText: string;
    if (hasSpread) {
      insertAt = properties[properties.length - 1].range().end.index;
      const hasComma = this.source[indexAt(this.source, insertAt)] === ",";
      if (hasComma) insertAt += 1;
      insertedText = built
        .map((property) => (multiline ? `\n${indent}${property},` : ` ${property},`))
        .join("");
      if (!hasComma) insertedText = `,${insertedText}`;
    } else {
      insertAt = objectNode.range().start.index + 1;
      if (multiline) {
        insertedText = built.map((property) => `\n${indent}${property},`).join("");
      } else if (properties.length) {
        insertedText = ` ${built.join(", ")},`;
      } else {
        insertedText = ` ${built.join(", ")} `;
      }
    }
    this.edits.push({
      startPos: insertAt,
      endPos: insertAt,
      insertedText: this.toSourceEol(insertedText),
    });
  }

  // Drop the binding's statement once no reference survives outside the edited
  // ranges. Call after finalizeRemovals so those ranges are complete.
  removeBindingIfUnused(binding: ModuleBinding): void {
    const statementRange = rangeOf(binding.statement);
    this.identifierNodes ??= this.rootNode.findAll({ rule: { kind: "identifier" } });
    const survivingReference = this.identifierNodes.some((identifier) => {
        if (identifier.text() !== binding.name) return false;
        const range = rangeOf(identifier);
        if (range.start >= statementRange.start && range.end <= statementRange.end) return false;
        return !isInsideAny(range, this.editedRanges);
      });
    if (survivingReference) return;
    const index = indexAt(this.source, statementRange.end);
    let end = index;
    if (this.source[end] === "\r") end += 1;
    if (this.source[end] === "\n") end += 1;
    // At the top of the file also swallow the blank line that separated it.
    while (
      statementRange.start === 0 &&
      (this.source[end] === "\n" || this.source[end] === "\r")
    ) {
      end += 1;
    }
    // Line breaks take one byte each.
    this.edits.push({
      startPos: statementRange.start,
      endPos: statementRange.end + end - index,
      insertedText: "",
    });
  }

  commit(): string {
    return this.rootNode.commitEdits(this.edits);
  }

  private clearContainer(parent: SgNode<Js>, children: SgNode<Js>[]): void {
    if (this.keepOpenTargets.has(parent.range().start.index) && children.length) {
      // New properties will be inserted after "{" — clear the content only.
      const first = children[0].range().start.index;
      const start = lineStart(this.source, first);
      this.removeText({
        start: start > parent.range().start.index ? start : first,
        end: parent.range().end.index - 1,
      });
    } else {
      this.edits.push(parent.replace(parent.kind() === "array" ? "[]" : "{}"));
      this.editedRanges.push(rangeOf(parent));
    }
  }

  // Delete each contiguous run of removed children up to the next kept
  // sibling, or back to the previous kept one for a trailing run.
  private removeChildRuns(children: SgNode<Js>[], removed: Set<number>): void {
    let index = 0;
    while (index < children.length) {
      if (!removed.has(children[index].range().start.index)) {
        index += 1;
        continue;
      }
      let runEnd = index;
      while (
        runEnd + 1 < children.length &&
        removed.has(children[runEnd + 1].range().start.index)
      ) {
        runEnd += 1;
      }
      const next = children[runEnd + 1];
      if (next) {
        this.removeText({
          start: children[index].range().start.index,
          end: next.range().start.index,
        });
      } else {
        this.removeText({
          start: children[index - 1].range().end.index,
          end: children[runEnd].range().end.index,
        });
      }
      index = runEnd + 1;
    }
  }
}
