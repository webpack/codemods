import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { guardBranchesOf, namedChildren, rangeOf, staticString } from "@webpack/codemod-utils";

const FUNCTION_KINDS = ["arrow_function", "function_expression", "generator_function"] as const;
const PLAIN_PLACEHOLDERS = ["ext", "name", "path", "query", "hash", "contenthash"];

export function isFunction(node: SgNode<Js>): boolean {
  return FUNCTION_KINDS.some((kind) => node.is(kind));
}

export function quoted(value: string, quote: string): string {
  const text = JSON.stringify(value);
  if (quote !== "'") return text;
  return `'${text.slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
}

// `[hash:8]` and `[contenthash:8]`. A hash type or digest, as in
// `[md5:hash:base64:8]`, has no equivalent in every webpack 5.
function isPlaceholder(content: string): boolean {
  if (PLAIN_PLACEHOLDERS.includes(content)) return true;
  const [name, length, ...rest] = content.split(":");
  return (
    (name === "hash" || name === "contenthash") &&
    !rest.length &&
    !!length &&
    Number.isInteger(Number(length))
  );
}

// webpack's `[ext]` includes the dot. Null when the name uses something webpack
// doesn't have, such as `[folder]`.
function convertTemplate(template: string): string | null {
  for (const part of template.split("[").slice(1)) {
    const end = part.indexOf("]");
    if (end < 0 || !isPlaceholder(part.slice(0, end))) return null;
  }
  const converted = template.replaceAll(".[ext]", "[EXT]");
  return converted.includes("[ext]") ? null : converted.replaceAll("[EXT]", "[ext]");
}

// The text of a `name` option as a webpack filename. Besides plain strings it
// follows ternaries, templates, concatenations and helpers that receive the
// name, like `assetsPath("img/[name].[ext]")`.
export function filenameText(node: SgNode<Js>, quote: string): string | null {
  const value = staticString(node);
  if (value !== null) {
    const converted = convertTemplate(value);
    // webpack rejects absolute paths.
    return !converted || converted.startsWith("/") ? null : quoted(converted, quote);
  }
  if (node.is("ternary_expression")) {
    return replaceInside(node, guardBranchesOf(node) ?? [], (branch) => filenameText(branch, quote));
  }
  if (!["template_string", "binary_expression", "call_expression"].includes(node.kind())) {
    return null;
  }
  if (node.is("binary_expression") && !node.field("operator")?.is("+")) return null;
  if (node.find({ rule: { any: FUNCTION_KINDS.map((kind) => ({ kind })) } })) return null;
  const fragments = node.findAll({ rule: { kind: "string_fragment" } });
  if (!fragments.some((fragment) => fragment.text().includes("[ext]"))) return null;
  return replaceInside(node, fragments, (fragment) => convertTemplate(fragment.text()));
}

// The text of the node with the given descendants, in source order, rewritten.
function replaceInside(
  node: SgNode<Js>,
  targets: SgNode<Js>[],
  convert: (target: SgNode<Js>) => string | null,
): string | null {
  const start = rangeOf(node).start;
  let text = node.text();
  for (const target of [...targets].reverse()) {
    const converted = convert(target);
    if (converted === null) return null;
    const range = rangeOf(target);
    text = text.slice(0, range.start - start) + converted + text.slice(range.end - start);
  }
  return text;
}

// The loaders add the slash between a public path and the name; webpack doesn't.
export function publicPathText(node: SgNode<Js>, quote: string): string | null {
  const value = staticString(node);
  if (value !== null) {
    if (!value || value.includes("[")) return null;
    return quoted(value.endsWith("/") ? value : `${value}/`, quote);
  }
  if (node.is("ternary_expression")) {
    return replaceInside(node, guardBranchesOf(node) ?? [], (branch) => publicPathText(branch, quote));
  }
  if (!node.is("template_string")) return null;
  const last = namedChildren(node).at(-1);
  if (!last?.is("string_fragment") || node.text().includes("[")) return null;
  return last.text().endsWith("/") ? node.text() : `${node.text().slice(0, -1)}/\``;
}

// `posix.join` of two static paths. Null for a `..` after another folder.
export function joinPaths(folder: string, name: string): string | null {
  const segments = `${folder}/${name}`.split("/").filter((part) => part && part !== ".");
  const firstFolder = segments.findIndex((part) => part !== "..");
  return segments.lastIndexOf("..") > firstFolder ? null : segments.join("/");
}

// The text of a number webpack can take as `maxSize`, which rejects strings.
export function numberText(node: SgNode<Js>, rootNode: SgNode<Js>): string | null {
  const value = staticString(node);
  if (value !== null) {
    const number = Number.parseInt(value, 10);
    return Number.isNaN(number) ? null : String(number);
  }
  return isNumber(node, rootNode) ? node.text() : null;
}

function isNumber(node: SgNode<Js> | null | undefined, rootNode: SgNode<Js>): boolean {
  if (!node) return false;
  if (node.is("number")) return true;
  if (node.is("parenthesized_expression")) return isNumber(namedChildren(node)[0], rootNode);
  if (node.is("unary_expression")) {
    return node.field("operator")?.text() === "-" && isNumber(node.field("argument"), rootNode);
  }
  if (node.is("binary_expression")) {
    return (
      ["+", "-", "*", "/", "**", "<<"].includes(node.field("operator")?.text() ?? "") &&
      isNumber(node.field("left"), rootNode) &&
      isNumber(node.field("right"), rootNode)
    );
  }
  if (node.is("ternary_expression")) {
    return (
      isNumber(node.field("consequence"), rootNode) && isNumber(node.field("alternative"), rootNode)
    );
  }
  if (node.is("call_expression")) {
    const callee = node.field("function")?.text() ?? "";
    return ["Number", "parseInt", "parseFloat", "Number.parseInt"].includes(callee);
  }
  if (!node.is("identifier")) return false;
  if (node.text() === "Infinity") return true;
  // A constant declared once in the file, and not as a parameter elsewhere.
  const declarations = rootNode.findAll({
    rule: {
      kind: "variable_declarator",
      has: { field: "name", kind: "identifier", pattern: node.text() },
      inside: { kind: "lexical_declaration", has: { field: "kind", pattern: "const" } },
    },
  });
  return declarations.length === 1 && isNumber(declarations[0].field("value"), rootNode);
}
