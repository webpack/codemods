import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  findPair,
  keyName,
  loaderNameOf,
  parseExpression,
  staticString,
} from "@webpack/codemod-utils";

import { constantOf, entryConstantOf, namedMembers, optionsConstantOf } from "./resolve";

export const ASSET_LOADERS = ["file-loader", "url-loader", "raw-loader"] as const;
export type AssetLoader = (typeof ASSET_LOADERS)[number];
export type LoaderOptions = Map<string, SgNode<Js>>;

// The loaders named in the strings of a file, or of part of it.
export function mentionedLoaders(rootNode: SgNode<Js>): AssetLoader[] {
  const texts = rootNode
    .findAll({ rule: { kind: "string_fragment" } })
    .map((fragment) => fragment.text());
  return ASSET_LOADERS.filter((name) => texts.some((text) => text.includes(name)));
}

export interface LoaderUse {
  loader: AssetLoader;
  // Null when they can't be read from the configuration.
  options: LoaderOptions | null;
  // Declarations of the variables that held them.
  declarators: SgNode<Js>[];
}

export function isAssetLoader(name: string): name is AssetLoader {
  return (ASSET_LOADERS as readonly string[]).includes(name);
}

// `name(file) { … }` as a function expression.
function functionOfMethod(method: SgNode<Js>): [string, SgNode<Js>] | null {
  const name = method.field("name");
  const params = method.field("parameters");
  const body = method.field("body");
  if (!name?.is("property_identifier") || !params || !body) return null;
  // Not `async`, `get`, `*`, …
  if (!method.text().startsWith(name.text())) return null;
  return [name.text(), parseExpression(`function ${params.text()} ${body.text()}`)];
}

// The string behind a variable, or the node as it is.
function constantStringOr(node: SgNode<Js>, rootNode: SgNode<Js>): SgNode<Js> {
  const value = node.is("identifier") ? constantOf(node.text(), rootNode)?.field("value") : null;
  return value && staticString(value) !== null ? value : node;
}

// Collects the options into `use`, following variables. False when some can't
// be read.
function readOptions(node: SgNode<Js>, rootNode: SgNode<Js>, use: LoaderUse): boolean {
  if (node.is("identifier") || node.is("shorthand_property_identifier")) {
    const constant = optionsConstantOf(node, rootNode);
    // A variable that spreads itself isn't valid code, but would never end.
    if (!constant || use.declarators.some((item) => item.id() === constant.declarator.id())) {
      return false;
    }
    use.declarators.push(constant.declarator);
    return readOptions(constant.value, rootNode, use);
  }
  if (!node.is("object") || !use.options) return false;
  for (const member of namedMembers(node)) {
    if (member.is("spread_element")) {
      const [source] = namedMembers(member);
      if (!source || !readOptions(source, rootNode, use)) return false;
      continue;
    }
    if (member.is("method_definition")) {
      const method = functionOfMethod(member);
      if (!method) return false;
      use.options.set(...method);
      continue;
    }
    if (member.is("shorthand_property_identifier")) {
      use.options.set(member.text(), constantStringOr(parseExpression(member.text()), rootNode));
      continue;
    }
    const value = member.is("pair") ? member.field("value") : null;
    const name = member.is("pair") ? keyName(member) : null;
    // Computed keys.
    if (!value || !name || name.startsWith("[")) return false;
    use.options.set(name, constantStringOr(value, rootNode));
  }
  return true;
}

// `?limit=8192&name=[name].[ext]`, or the `?{"limit":8192}` form.
function readQuery(query: string, rootNode: SgNode<Js>, use: LoaderUse): boolean {
  if (query.startsWith("{")) return readOptions(parseExpression(query), rootNode, use);
  for (const part of query.replaceAll(",", "&").split("&").filter(Boolean)) {
    const equals = part.indexOf("=");
    const name = equals < 0 ? part : part.slice(0, equals);
    if (name.startsWith("+") || name.startsWith("-") || name.endsWith("[]")) return false;
    let value = "true";
    if (equals >= 0) {
      try {
        value = decodeURIComponent(part.slice(equals + 1));
      } catch {
        return false;
      }
      if (value !== "true" && value !== "false") value = JSON.stringify(value);
    }
    use.options?.set(name, parseExpression(value));
  }
  return true;
}

// The asset loader named by a request like `url-loader?limit=8192`, with the
// options written next to it.
export function loaderUseOfRequest(
  request: string,
  written: SgNode<Js> | null | undefined,
  rootNode: SgNode<Js>,
): LoaderUse | null {
  const queryStart = request.indexOf("?");
  const loader = queryStart < 0 ? request : request.slice(0, queryStart);
  if (!isAssetLoader(loader)) return null;
  const use: LoaderUse = { loader, options: new Map(), declarators: [] };
  const isRead =
    queryStart >= 0
      ? !written && readQuery(request.slice(queryStart + 1), rootNode, use)
      : !written || readOptions(written, rootNode, use);
  if (!isRead) use.options = null;
  return use;
}

// `"url-loader"`, `require.resolve("url-loader")` or a variable with one.
function requestOf(
  node: SgNode<Js> | null | undefined,
  rootNode: SgNode<Js>,
  declarators: SgNode<Js>[],
): string | null {
  if (!node?.is("identifier")) return node ? (staticString(node) ?? loaderNameOf(node)) : null;
  const declarator = constantOf(node.text(), rootNode);
  const value = declarator?.field("value");
  // An object here is one that the file doesn't only read.
  if (!declarator || !value || value.is("identifier") || value.is("object")) return null;
  declarators.push(declarator);
  return staticString(value) ?? loaderNameOf(value);
}

// The asset loader behind a `use` entry, or behind a rule's own `loader`.
export function loaderUseOf(node: SgNode<Js>, rootNode: SgNode<Js>): LoaderUse | null {
  const declarators: SgNode<Js>[] = [];
  let entry = node;
  if (node.is("identifier")) {
    const constant = entryConstantOf(node, rootNode);
    if (constant) {
      declarators.push(constant.declarator);
      entry = constant.value;
    }
  }
  const loader = entry.is("object") ? findPair(entry, "loader")?.field("value") : entry;
  const request = requestOf(loader, rootNode, declarators);
  if (!request) return null;
  const members = entry.is("object") ? namedMembers(entry) : [];
  const written =
    findPair(entry, "options")?.field("value") ??
    members.find(
      (child) => child.is("shorthand_property_identifier") && child.text() === "options",
    );
  const use = loaderUseOfRequest(request, written, rootNode);
  if (!use) return null;
  use.declarators.push(...declarators);
  // Options can also come from a spread, and `query` is their old name.
  const isHidden = members.some(
    (child) => child.is("spread_element") || (child.is("pair") && keyName(child) === "query"),
  );
  return isHidden ? { ...use, options: null } : use;
}
