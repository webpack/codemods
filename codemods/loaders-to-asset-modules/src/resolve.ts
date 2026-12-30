import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { keyName, namedChildren, rangeOf } from "@webpack/codemod-utils";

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

// The object a variable holds, when the file only uses it as loader options.
export function optionsConstantOf(
  identifier: SgNode<Js>,
  rootNode: SgNode<Js>,
): { declarator: SgNode<Js>; value: SgNode<Js> } | null {
  const declarator = constantOf(identifier.text(), rootNode);
  const value = declarator?.field("value");
  if (!declarator || !value?.is("object")) return null;
  const nameStart = rangeOf(declarator).start;
  const uses = rootNode
    .findAll({ rule: { any: [{ kind: "identifier" }, { kind: "shorthand_property_identifier" }] } })
    .filter((node) => node.text() === identifier.text() && rangeOf(node).start !== nameStart);
  return uses.every(readsOptions) ? { declarator, value } : null;
}

export function namedMembers(objectNode: SgNode<Js>): SgNode<Js>[] {
  return withoutComments(namedChildren(objectNode));
}
