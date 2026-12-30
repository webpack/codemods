import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { guardBranchesOf, namedChildren, rangeOf, staticString } from "@webpack/codemod-utils";

import { constantOf } from "./resolve";

const PLAIN_PLACEHOLDERS = ["ext", "name", "path", "query"];
const HASHES = ["hash", "contenthash"];
const DIGESTS = ["base26", "base32", "base36", "base49", "base52", "base58", "base62", "base64"];

export function quoted(value: string, quote: string): string {
  const text = JSON.stringify(value);
  if (quote !== "'") return text;
  return `'${text.slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
}

// `[<type>:hash:<digest>:<length>]` without the hash type, which webpack sets
// for the whole build in `output.hashFunction`.
function convertPlaceholder(content: string): string | null {
  if (PLAIN_PLACEHOLDERS.includes(content)) return `[${content}]`;
  const parts = content.split(":");
  const [name, ...rest] = HASHES.includes(parts[0]) ? parts : parts.slice(1);
  if (!HASHES.includes(name)) return null;
  const settings = rest[0] === "hex" ? rest.slice(1) : rest;
  const length = DIGESTS.includes(settings[0]) ? settings.slice(1) : settings;
  const isValid = !length.length || (length.length === 1 && Number.isInteger(Number(length[0] || NaN)));
  return isValid ? `[${[name, ...settings].join(":")}]` : null;
}

// webpack's `[ext]` includes the dot. Null when the name uses something webpack
// doesn't have. `extra` converts more placeholders.
export function convertTemplate(
  template: string,
  extra: (content: string) => string | null = () => null,
): string | null {
  const [start, ...parts] = template.split("[");
  let converted = start;
  for (const part of parts) {
    const end = part.indexOf("]");
    const content = part.slice(0, Math.max(end, 0));
    const placeholder = extra(content) ?? convertPlaceholder(content);
    if (end < 0 || !placeholder) return null;
    if (content === "ext") {
      if (!converted.endsWith(".")) return null;
      converted = converted.slice(0, -1);
    }
    converted += placeholder + part.slice(end + 1);
  }
  return converted;
}

// The text of the node with the given descendants, in source order, rewritten.
export function replaceInside(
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

// The text of a `name` option that isn't a plain string: ternaries, templates,
// concatenations and helpers that receive the name, like
// `assetsPath("img/[name].[ext]")`.
export function filenameExpression(node: SgNode<Js>, quote: string): string | null {
  const value = staticString(node);
  if (value !== null) {
    const converted = convertTemplate(value);
    // webpack rejects absolute paths.
    return !converted || converted.startsWith("/") ? null : quoted(converted, quote);
  }
  if (node.is("ternary_expression")) {
    return replaceInside(node, guardBranchesOf(node) ?? [], (branch) =>
      filenameExpression(branch, quote),
    );
  }
  const isConcatenation =
    node.is("binary_expression") && node.field("operator")?.text() === "+";
  if (!node.is("template_string") && !node.is("call_expression") && !isConcatenation) return null;
  if (node.find({ rule: { any: [{ kind: "arrow_function" }, { kind: "function_expression" }] } })) {
    return null;
  }
  const fragments = node.findAll({ rule: { kind: "string_fragment" } });
  if (!fragments.some((fragment) => fragment.text().includes("[ext]"))) return null;
  return replaceInside(node, fragments, (fragment) => convertTemplate(fragment.text()));
}

// The loaders add the slash between a public path and the name; webpack doesn't.
export function publicPathText(node: SgNode<Js>, quote: string): string | null {
  const value = staticString(node);
  if (value !== null) {
    if (!value || value.includes("[")) return null;
    return quoted(value.endsWith("/") ? value : `${value}/`, quote);
  }
  if (node.is("ternary_expression")) {
    return replaceInside(node, guardBranchesOf(node) ?? [], (branch) =>
      publicPathText(branch, quote),
    );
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

// The text of a url-loader `limit` as webpack's `maxSize`, which only takes
// numbers.
export function maxSizeText(node: SgNode<Js>, rootNode: SgNode<Js>): string | null {
  // Never and always.
  if (node.is("false")) return "-1";
  if (node.is("true")) return "Infinity";
  const value = staticString(node);
  if (value !== null) {
    const number = Number.parseInt(value, 10);
    return Number.isNaN(number) ? null : String(number);
  }
  if (node.is("ternary_expression")) {
    return replaceInside(node, guardBranchesOf(node) ?? [], (branch) =>
      maxSizeText(branch, rootNode),
    );
  }
  if (isNumber(node, rootNode)) return node.text();
  return isNumericString(node, rootNode) ? `Number(${node.text()})` : null;
}

// `process.env.LIMIT || 8192`: a string when the variable is set.
function isNumericString(node: SgNode<Js> | null | undefined, rootNode: SgNode<Js>): boolean {
  if (!node) return false;
  if (node.is("parenthesized_expression")) return isNumericString(namedChildren(node)[0], rootNode);
  if (node.is("identifier")) {
    return isNumericString(constantOf(node.text(), rootNode)?.field("value"), rootNode);
  }
  if (!node.is("binary_expression")) return false;
  const left = node.field("left")?.text() ?? "";
  const right = node.field("right");
  if (!["||", "??"].includes(node.field("operator")?.text() ?? "")) return false;
  if (!left.startsWith("process.env.") && !left.startsWith("process.env[")) return false;
  const text = staticString(right);
  return text === null ? isNumber(right, rootNode) : !!text && !Number.isNaN(Number(text));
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
    return (guardBranchesOf(node) ?? []).every((branch) => isNumber(branch, rootNode));
  }
  if (node.is("call_expression")) {
    const callee = node.field("function")?.text() ?? "";
    return ["Number", "parseInt", "parseFloat", "Number.parseInt"].includes(callee);
  }
  if (!node.is("identifier")) return false;
  if (node.text() === "Infinity") return true;
  return isNumber(constantOf(node.text(), rootNode)?.field("value"), rootNode);
}
