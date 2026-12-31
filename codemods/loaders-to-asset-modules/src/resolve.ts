import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { keyName, namedChildren, rangeOf } from "@webpack/codemod-utils";

// The whitespace before the node's line. The positions of nodes count bytes, so
// they can't index a string that has other than ASCII characters.
export function indentOf(node: SgNode<Js>, source: string): string {
  const line = source.split("\n")[node.range().start.line] ?? "";
  return line.slice(0, line.length - line.trimStart().length);
}

export function withoutComments(nodes: SgNode<Js>[]): SgNode<Js>[] {
  return nodes.filter((node) => !node.is("comment"));
}

// The only `const` with that name in the file. Two of them could be in
// different scopes.
export function constantOf(name: string, rootNode: SgNode<Js>): SgNode<Js> | null {
  const declarators = rootNode
    .findAll({ rule: { kind: "variable_declarator" } })
    .filter((node) => node.field("name")?.text() === name);
  if (declarators.length !== 1) return null;
  const isConstant = declarators[0].parent()?.field("kind")?.text() === "const";
  return isConstant ? declarators[0] : null;
}

// Uses that read the object as loader options: `options: name`, `{ options }`,
// `...name` and webpack-chain's `.options(name)`. Any other could change it.
function readsOptions(identifier: SgNode<Js>): boolean {
  if (identifier.is("shorthand_property_identifier")) return identifier.text() === "options";
  const parent = identifier.parent();
  if (parent?.is("spread_element")) return true;
  if (parent?.is("pair")) return keyName(parent) === "options";
  if (!parent?.is("arguments")) return false;
  const callee = parent.parent()?.field("function");
  return !!callee?.is("member_expression") && callee.field("property")?.text() === "options";
}

// Uses that read the object as an entry of `use`, alone or in a list that can
// have conditions.
function readsEntry(identifier: SgNode<Js>): boolean {
  let parent = identifier.parent();
  while (
    parent?.is("binary_expression") ||
    parent?.is("ternary_expression") ||
    parent?.is("parenthesized_expression")
  ) {
    parent = parent.parent();
  }
  if (parent?.is("spread_element")) return true;
  if (parent?.is("array")) {
    parent = parent.parent();
    // `[…].filter(Boolean)`
    if (parent?.is("member_expression")) parent = parent.parent()?.parent() ?? null;
  }
  return !!parent?.is("pair") && keyName(parent) === "use";
}

export function optionsConstantOf(
  identifier: SgNode<Js>,
  rootNode: SgNode<Js>,
): ObjectConstant | null {
  return objectConstantOf(identifier, rootNode, readsOptions);
}

// The loader entry a variable holds.
export function entryConstantOf(
  identifier: SgNode<Js>,
  rootNode: SgNode<Js>,
): ObjectConstant | null {
  return objectConstantOf(identifier, rootNode, readsEntry);
}

interface ObjectConstant {
  declarator: SgNode<Js>;
  value: SgNode<Js>;
}

// The object a variable holds, when every use of it in the file only reads it.
function objectConstantOf(
  identifier: SgNode<Js>,
  rootNode: SgNode<Js>,
  isRead: (use: SgNode<Js>) => boolean,
): ObjectConstant | null {
  const declarator = constantOf(identifier.text(), rootNode);
  const value = declarator?.field("value");
  if (!declarator || !value?.is("object")) return null;
  const nameStart = rangeOf(declarator).start;
  const uses = rootNode
    .findAll({ rule: { any: [{ kind: "identifier" }, { kind: "shorthand_property_identifier" }] } })
    .filter((node) => node.text() === identifier.text() && rangeOf(node).start !== nameStart);
  return uses.every(isRead) ? { declarator, value } : null;
}

export function namedMembers(objectNode: SgNode<Js>): SgNode<Js>[] {
  return withoutComments(namedChildren(objectNode));
}
