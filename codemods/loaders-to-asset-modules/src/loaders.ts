import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  findPair,
  keyName,
  loaderNameOf,
  namedChildren,
  parseExpression,
} from "@webpack/codemod-utils";

export const ASSET_LOADERS = ["file-loader", "url-loader", "raw-loader"] as const;
export type AssetLoader = (typeof ASSET_LOADERS)[number];
export type LoaderOptions = Map<string, SgNode<Js>>;

export interface LoaderUse {
  loader: AssetLoader;
  // Null when they can't be read from the configuration.
  options: LoaderOptions | null;
}

function isAssetLoader(name: string): name is AssetLoader {
  return (ASSET_LOADERS as readonly string[]).includes(name);
}

export function withoutComments(nodes: SgNode<Js>[]): SgNode<Js>[] {
  return nodes.filter((node) => !node.is("comment"));
}

function optionsOfObject(node: SgNode<Js>): LoaderOptions | null {
  if (!node.is("object")) return null;
  const options: LoaderOptions = new Map();
  for (const member of withoutComments(namedChildren(node))) {
    const value = member.is("pair") ? member.field("value") : null;
    const name = member.is("pair") ? keyName(member) : null;
    // Spreads, shorthands, methods and computed keys.
    if (!value || !name || name.startsWith("[")) return null;
    options.set(name, value);
  }
  return options;
}

// `?limit=8192&name=[name].[ext]`, or the `?{"limit":8192}` form.
function optionsOfQuery(query: string): LoaderOptions | null {
  if (query.startsWith("{")) return optionsOfObject(parseExpression(query));
  const options: LoaderOptions = new Map();
  for (const part of query.replaceAll(",", "&").split("&").filter(Boolean)) {
    const equals = part.indexOf("=");
    const name = equals < 0 ? part : part.slice(0, equals);
    if (name.startsWith("+") || name.startsWith("-") || name.endsWith("[]")) return null;
    let value = "true";
    if (equals >= 0) {
      try {
        value = decodeURIComponent(part.slice(equals + 1));
      } catch {
        return null;
      }
      if (value !== "true" && value !== "false") value = JSON.stringify(value);
    }
    options.set(name, parseExpression(value));
  }
  return options;
}

// The asset loader behind a `use` entry, or behind a rule's own `loader`.
export function loaderUseOf(node: SgNode<Js>): LoaderUse | null {
  const request = loaderNameOf(node);
  if (!request) return null;
  const queryStart = request.indexOf("?");
  const loader = queryStart < 0 ? request : request.slice(0, queryStart);
  if (!isAssetLoader(loader)) return null;
  const written = node.is("object") ? findPair(node, "options")?.field("value") : undefined;
  if (queryStart >= 0) {
    return { loader, options: written ? null : optionsOfQuery(request.slice(queryStart + 1)) };
  }
  if (written) return { loader, options: optionsOfObject(written) };
  // `options` can still be a shorthand or come from a spread, and `query` is its
  // old name.
  const isHidden =
    node.is("object") &&
    withoutComments(namedChildren(node)).some(
      (child) =>
        child.is("spread_element") ||
        child.text() === "options" ||
        (child.is("pair") && keyName(child) === "query"),
    );
  return { loader, options: isHidden ? null : new Map() };
}
