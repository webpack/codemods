import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { namedChildren } from "@webpack/codemod-utils";

import { constantOf, withoutComments } from "./resolve";

const JOIN_CALLEES = ["join", "path.join", "path.posix.join", "posix.join"];

export interface OptionFunction {
  node: SgNode<Js>;
  // How to call it: its name, or the whole function in parentheses.
  callee: string;
  isInline: boolean;
  params: string[];
}

function isFunction(node: SgNode<Js> | null | undefined): node is SgNode<Js> {
  return !!node && (node.is("arrow_function") || node.is("function_expression"));
}

// A function written as an option, or declared once in the file.
export function functionOf(node: SgNode<Js>, rootNode: SgNode<Js>): OptionFunction | null {
  let target: SgNode<Js> | null | undefined = node;
  if (node.is("identifier")) {
    const declarations = rootNode
      .findAll({ rule: { kind: "function_declaration" } })
      .filter((item) => item.field("name")?.text() === node.text());
    const constant = constantOf(node.text(), rootNode)?.field("value");
    if (declarations.length + (constant ? 1 : 0) !== 1) return null;
    target = declarations[0] ?? constant;
    if (!target?.is("function_declaration") && !isFunction(target)) return null;
  } else if (!isFunction(node)) {
    return null;
  }
  if (target.text().startsWith("async")) return null;
  // `this` was the loader's own options or context.
  if (target.find({ rule: { any: [{ kind: "this" }, { pattern: "arguments" }] } })) return null;

  const single = target.field("parameter");
  const list = target.field("parameters");
  const nodes = single ? [single] : list ? withoutComments(namedChildren(list)) : [];
  const params: string[] = [];
  for (const param of nodes) {
    const name = param.is("identifier") ? param : param.field("pattern");
    if (!name?.is("identifier") || param.field("value")) return null;
    params.push(name.text());
  }
  const isInline = !node.is("identifier");
  return { node: target, callee: isInline ? `(${node.text()})` : node.text(), isInline, params };
}

export function usesOf(fn: OptionFunction, param: string): SgNode<Js>[] {
  const body = fn.node.field("body");
  if (!body) return [];
  return [body, ...body.findAll({ rule: { any: [{ kind: "identifier" }, { kind: "shorthand_property_identifier" }] } })]
    .filter(
      (node, index, nodes) =>
        node.text() === param &&
        nodes.findIndex((other) => other.id() === node.id()) === index &&
        (node.is("identifier") || node.is("shorthand_property_identifier")),
    );
}

function returnedValues(fn: OptionFunction): SgNode<Js>[] | null {
  const body = fn.node.field("body");
  if (!body) return null;
  if (!body.is("statement_block")) return [body];
  // A nested function has its own returns.
  if (body.find({ rule: { any: [{ kind: "arrow_function" }, { kind: "function_expression" }, { kind: "function_declaration" }] } })) {
    return null;
  }
  const values = body
    .findAll({ rule: { kind: "return_statement" } })
    .map((statement) => withoutComments(namedChildren(statement))[0]);
  return values.length && values.every(Boolean) ? values : null;
}

function isJoin(node: SgNode<Js>): boolean {
  return node.is("call_expression") && JOIN_CALLEES.includes(node.field("function")?.text() ?? "");
}

// How many times the value uses the parameter just to build a longer string.
function concatenatedUses(node: SgNode<Js>, param: string): number {
  if (node.is("identifier")) return node.text() === param ? 1 : 0;
  const isTransparent =
    node.is("template_string") ||
    node.is("template_substitution") ||
    node.is("parenthesized_expression") ||
    (node.is("binary_expression") && node.field("operator")?.text() === "+");
  let parts: SgNode<Js>[] = [];
  if (isTransparent) parts = namedChildren(node);
  else if (node.is("ternary_expression")) {
    parts = [node.field("consequence"), node.field("alternative")].filter((part) => part !== null);
  } else if (isJoin(node)) {
    const args = node.field("arguments");
    parts = args ? namedChildren(args) : [];
  }
  return parts.reduce((total, part) => total + concatenatedUses(part, param), 0);
}

// webpack hands over the name before filling in its placeholders, so the
// function can only place it somewhere, not look inside.
export function onlyConcatenates(fn: OptionFunction): boolean {
  const [param] = fn.params;
  if (!param) return true;
  const values = returnedValues(fn);
  if (!values) return false;
  const total = values.reduce((sum, value) => sum + concatenatedUses(value, param), 0);
  return total === usesOf(fn, param).length;
}

function endsWithParam(node: SgNode<Js> | null | undefined, param: string, inJoin: boolean): boolean {
  if (!node) return false;
  if (node.is("identifier")) return node.text() === param;
  if (node.is("parenthesized_expression") || node.is("template_substitution")) {
    return endsWithParam(namedChildren(node)[0], param, inJoin);
  }
  if (node.is("ternary_expression")) {
    return (
      endsWithParam(node.field("consequence"), param, inJoin) &&
      endsWithParam(node.field("alternative"), param, inJoin)
    );
  }
  if (node.is("template_string")) {
    const last = namedChildren(node).at(-1);
    return !!last?.is("template_substitution") && endsWithParam(last, param, inJoin);
  }
  if (node.is("binary_expression")) {
    return node.field("operator")?.text() === "+" && endsWithParam(node.field("right"), param, inJoin);
  }
  if (!inJoin || !isJoin(node)) return false;
  const args = node.field("arguments");
  return endsWithParam(args && namedChildren(args).at(-1), param, inJoin);
}

// Whether every result is a prefix followed by the name, which webpack adds by
// itself. A join drops the slash before an empty name, which only a folder can
// do without.
export function onlyAddsPrefix(fn: OptionFunction, allowJoin: boolean): boolean {
  const [param] = fn.params;
  const values = param ? returnedValues(fn) : null;
  if (!values || !onlyConcatenates(fn)) return false;
  return (
    values.every((value) => endsWithParam(value, param, allowJoin)) &&
    values.every((value) => concatenatedUses(value, param) === branchCount(value))
  );
}

function branchCount(node: SgNode<Js>): number {
  if (node.is("parenthesized_expression")) return branchCount(namedChildren(node)[0]);
  if (!node.is("ternary_expression")) return 1;
  const branches = [node.field("consequence"), node.field("alternative")];
  return branches.reduce((total, branch) => total + (branch ? branchCount(branch) : 0), 0);
}
