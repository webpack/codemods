import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { parseExpression, staticString } from "@webpack/codemod-utils";

import { type LoaderOptions, type LoaderUse, loaderUseOf } from "./loaders";
import { filenameText, isFunction, joinPaths, numberText, publicPathText, quoted } from "./values";

const FILE_OPTIONS = ["name", "outputPath", "publicPath", "emitFile", "context", "esModule"];
const URL_OPTIONS = ["limit", "mimetype", "encoding", "fallback", "esModule"];
// What file-loader and url-loader use without a `name`.
const DEFAULT_FILENAME = "[contenthash][ext]";

export interface ConfigContext {
  rootNode: SgNode<Js>;
  // Quote character for the strings it writes.
  quote: string;
  // `output.assetModuleFilename` would rename files that had the loader's
  // default name.
  hasAssetModuleFilename: boolean;
}

function hasOnly(options: LoaderOptions, names: string[]): boolean {
  return [...options.keys()].every((name) => names.includes(name));
}

function objectText(name: string, properties: string[]): string[] {
  return properties.length ? [`${name}: { ${properties.join(", ")} }`] : [];
}

function fileGenerator(options: LoaderOptions, context: ConfigContext): string[] | null {
  if (!hasOnly(options, FILE_OPTIONS)) return null;
  const { quote } = context;
  const name = options.get("name");
  const properties: string[] = [];

  // The base folder of `[path]`, which webpack always takes from its own
  // `context`.
  if (options.has("context") && name?.text().includes("[path]")) return null;

  let filename = name ? filenameText(name, quote) : null;
  if (name && !filename) return null;
  if (!name && context.hasAssetModuleFilename) filename = quoted(DEFAULT_FILENAME, quote);

  const outputPathNode = options.get("outputPath");
  const outputPath = outputPathNode ? staticString(outputPathNode) : "";
  if (outputPath === null || outputPath.startsWith("/") || outputPath.includes("[")) return null;

  const publicPathNode = options.get("publicPath");
  // The loaders ignore an empty one.
  const hasPublicPath = !!publicPathNode && staticString(publicPathNode) !== "";
  const publicPath = hasPublicPath ? publicPathText(publicPathNode, quote) : null;
  if (hasPublicPath && !publicPath) return null;

  if (outputPath && !hasPublicPath) {
    // The folder is part of the URL too.
    const baseName = filename ? staticString(parseExpression(filename)) : DEFAULT_FILENAME;
    const joined = baseName === null ? null : joinPaths(outputPath, baseName);
    if (joined === null) return null;
    filename = quoted(joined, quote);
  }
  if (filename) properties.push(`filename: ${filename}`);
  if (outputPath && hasPublicPath) properties.push(`outputPath: ${quoted(outputPath, quote)}`);
  if (publicPath) properties.push(`publicPath: ${publicPath}`);

  const emitFile = options.get("emitFile");
  if (emitFile && isFunction(emitFile)) return null;
  if (emitFile && !emitFile.is("true")) properties.push(`emit: ${emitFile.text()}`);
  return properties;
}

function dataUrlGenerator(options: LoaderOptions, quote: string): string[] | null {
  const properties: string[] = [];
  const mimetype = options.get("mimetype");
  if (mimetype && !mimetype.is("true")) {
    const value = staticString(mimetype);
    if (!value) return null;
    properties.push(`mimetype: ${quoted(value, quote)}`);
  }
  const encoding = options.get("encoding");
  if (encoding?.is("false")) properties.push("encoding: false");
  else if (encoding && !encoding.is("true") && staticString(encoding) !== "base64") return null;
  return objectText("dataUrl", properties);
}

// The options url-loader hands to file-loader for files over the limit.
function fallbackOptions(options: LoaderOptions): LoaderOptions | null {
  const merged: LoaderOptions = new Map(
    [...options].filter(([name]) => name === "esModule" || !URL_OPTIONS.includes(name)),
  );
  const fallback = options.get("fallback");
  if (!fallback) return merged;
  const use = loaderUseOf(fallback);
  if (use?.loader !== "file-loader" || !use.options) return null;
  for (const [name, value] of use.options) merged.set(name, value);
  return merged;
}

function urlProperties(options: LoaderOptions, context: ConfigContext): string[] | null {
  if (!hasOnly(options, [...URL_OPTIONS, ...FILE_OPTIONS])) return null;
  const { quote } = context;
  const limit = options.get("limit");
  if (limit?.is("false")) {
    const fileOptions = fallbackOptions(options);
    const generator = fileOptions && fileGenerator(fileOptions, context);
    return generator && [typeText("asset/resource", quote), ...objectText("generator", generator)];
  }
  const dataUrl = dataUrlGenerator(options, quote);
  if (!dataUrl) return null;
  // Without a limit nothing is written to disk, so the file options are unused.
  if (!limit || limit.is("true")) {
    return [typeText("asset/inline", quote), ...objectText("generator", dataUrl)];
  }
  const maxSize = numberText(limit, context.rootNode);
  const fileOptions = fallbackOptions(options);
  const generator = fileOptions && fileGenerator(fileOptions, context);
  if (!maxSize || !generator) return null;
  return [
    typeText("asset", quote),
    `parser: { dataUrlCondition: { maxSize: ${maxSize} } }`,
    ...objectText("generator", [...dataUrl, ...generator]),
  ];
}

function typeText(type: string, quote: string): string {
  return `type: ${quoted(type, quote)}`;
}

// The rule properties that replace the loader, or null when webpack can't do
// the same.
export function assetModuleProperties(use: LoaderUse, context: ConfigContext): string[] | null {
  const { loader, options } = use;
  if (!options) return null;
  if (loader === "raw-loader") {
    return hasOnly(options, ["esModule"]) ? [typeText("asset/source", context.quote)] : null;
  }
  if (loader === "url-loader") return urlProperties(options, context);
  const generator = fileGenerator(options, context);
  return (
    generator && [typeText("asset/resource", context.quote), ...objectText("generator", generator)]
  );
}
