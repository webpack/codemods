import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { staticString } from "@webpack/codemod-utils";

import {
  type OptionFunction,
  functionOf,
  onlyAddsPrefix,
  onlyConcatenates,
  usesOf,
} from "./functions";
import { type LoaderOptions, type LoaderUse, loaderUseOf } from "./loaders";
import {
  convertTemplate,
  filenameExpression,
  joinPaths,
  maxSizeText,
  publicPathText,
  quoted,
  replaceInside,
} from "./values";

const FILE_OPTIONS = [
  "name",
  "outputPath",
  "publicPath",
  "emitFile",
  "context",
  "regExp",
  "esModule",
];
const URL_OPTIONS = ["limit", "mimetype", "encoding", "generator", "fallback", "esModule"];
// What file-loader and url-loader use without a `name`.
const DEFAULT_FILENAME = "[contenthash][ext]";

export interface ConfigContext {
  rootNode: SgNode<Js>;
  // Quote character for the strings it writes.
  quote: string;
  // `output.assetModuleFilename` would rename files that had the loader's
  // default name.
  hasAssetModuleFilename: boolean;
  isTypeScript: boolean;
}

// A rule property and the text of its value.
export type RuleProperty = [name: string, value: string];

// A value for webpack, which can need the module it is for.
interface Computed {
  text: string;
  isDynamic: boolean;
}

function hasOnly(options: LoaderOptions, names: string[]): boolean {
  return [...options.keys()].every((name) => names.includes(name));
}

function objectProperty(name: string, members: string[]): RuleProperty[] {
  return members.length ? [[name, `{ ${members.join(", ")} }`]] : [];
}

// The file's path, which webpack doesn't pass on its own.
function resourcePath(context: ConfigContext): string {
  return context.isTypeScript ? "module!.nameForCondition()!" : "module.nameForCondition()";
}

function computedText({ text, isDynamic }: Computed): string {
  if (!isDynamic) return text;
  return text.includes("module") ? `({ module }) => ${text}` : `() => ${text}`;
}

// Calls a function of the loader's with as many arguments as it declares.
function callOf(fn: OptionFunction, args: (string | null)[]): string | null {
  const passed = fn.params.map((param, index) =>
    // `undefined` keeps the place of one it declares but doesn't use.
    usesOf(fn, param).length ? (args[index] ?? null) : "undefined",
  );
  while (passed.at(-1) === "undefined") passed.pop();
  return passed.includes(null) ? null : `${fn.callee}(${passed.join(", ")})`;
}

// A plain name, whose `[folder]` and `[1]` need the path of the file.
function staticFilename(
  name: string,
  regExp: SgNode<Js> | undefined,
  context: ConfigContext,
): Computed | null {
  const path = resourcePath(context);
  const pattern = regExp && staticString(regExp);
  const matcher = typeof pattern === "string" ? `new RegExp(${JSON.stringify(pattern)})` : regExp?.text();
  let isDynamic = false;
  const converted = convertTemplate(name, (content) => {
    let value = "";
    if (content === "folder") value = `${path}.split(/[\\\\/]/).at(-2)`;
    else if (matcher && content && Number.isInteger(Number(content))) {
      value = `${path}.match(${matcher})?.[${content}] ?? "[${content}]"`;
    }
    if (!value) return null;
    isDynamic = true;
    return `\${${value}}`;
  });
  if (!converted || converted.startsWith("/")) return null;
  if (!isDynamic) return { text: quoted(converted, context.quote), isDynamic };
  // They would need escaping inside a template string.
  if (name.includes("`") || name.includes("\\") || name.includes("${")) return null;
  return { text: `\`${converted}\``, isDynamic };
}

// A name function gets the path of the file, and returns a loader template.
function filenameFromFunction(fn: OptionFunction, context: ConfigContext): Computed | null {
  const fragments = fn.node.findAll({ rule: { kind: "string_fragment" } });
  const text = replaceInside(fn.node, fragments, (fragment) => convertTemplate(fragment.text()));
  if (text === null) return null;
  const isVisible = fragments.some((fragment) => fragment.text().includes("[ext]"));
  const query = context.isTypeScript ? null : "module.resourceResolveData.query || undefined";
  const canRewrite = fn.isInline && isVisible;
  const callee = canRewrite ? `(${text})` : fn.callee;
  const call = callOf({ ...fn, callee }, [resourcePath(context), query]);
  if (!call) return null;
  return { text: canRewrite ? call : `${call}.replaceAll(".[ext]", "[ext]")`, isDynamic: true };
}

function filenameOf(
  options: LoaderOptions,
  folder: string,
  context: ConfigContext,
): Computed | null {
  const name = options.get("name");
  const value = name ? staticString(name) : DEFAULT_FILENAME.replace("[ext]", ".[ext]");
  if (value !== null) {
    const joined = folder ? joinPaths(folder, value) : value;
    return joined === null ? null : staticFilename(joined, options.get("regExp"), context);
  }
  if (!name || options.has("regExp")) return null;
  const fn = functionOf(name, context.rootNode);
  const text = fn ? null : filenameExpression(name, context.quote);
  const filename = fn ? filenameFromFunction(fn, context) : text ? { text, isDynamic: false } : null;
  if (!filename || !folder) return filename;
  const prefix = joinPaths(folder, "");
  if (prefix === null) return null;
  return { ...filename, text: `${quoted(`${prefix}/`, context.quote)} + (${filename.text})` };
}

function fileGenerator(options: LoaderOptions, context: ConfigContext): string[] | null {
  if (!hasOnly(options, FILE_OPTIONS)) return null;
  const { quote, rootNode } = context;
  const nameNode = options.get("name");
  const contextText = options.get("context")?.text() ?? null;
  // The base folder of `[path]` and `[folder]`, which webpack always takes from
  // its own `context`.
  if (contextText && ["[path]", "[folder]"].some((item) => nameNode?.text().includes(item))) {
    return null;
  }

  const publicPathNode = options.get("publicPath");
  // The loaders ignore an empty one.
  const hasPublicPath = !!publicPathNode && staticString(publicPathNode) !== "";
  const outputPathNode = options.get("outputPath");
  const outputPathFunction = outputPathNode && functionOf(outputPathNode, rootNode);
  const folder = outputPathNode && !outputPathFunction ? staticString(outputPathNode) : "";
  if (folder === null || folder.startsWith("/") || folder.includes("[")) return null;
  const pathArgs = [resourcePath(context), contextText];

  // Without a public path, the folder is part of the URL too.
  let filename = filenameOf(options, hasPublicPath ? "" : folder, context);
  if (!filename) return null;
  if (outputPathFunction && !hasPublicPath) {
    if (!onlyConcatenates(outputPathFunction)) return null;
    const text = callOf(outputPathFunction, [filename.text, ...pathArgs]);
    if (!text) return null;
    filename = { text, isDynamic: true };
  }
  const isDefault = !nameNode && !(outputPathNode && !hasPublicPath && (folder || outputPathFunction));
  const members: string[] = [];
  if (!isDefault || context.hasAssetModuleFilename) {
    members.push(`filename: ${computedText(filename)}`);
  }

  if (hasPublicPath) {
    if (outputPathFunction) {
      if (!onlyAddsPrefix(outputPathFunction, true)) return null;
      const text = callOf(outputPathFunction, [quoted("", quote), ...pathArgs]);
      if (!text) return null;
      members.push(`outputPath: ${computedText({ text, isDynamic: true })}`);
    } else if (folder) {
      members.push(`outputPath: ${quoted(folder, quote)}`);
    }
    const publicPathFunction = functionOf(publicPathNode, rootNode);
    if (publicPathFunction && !onlyAddsPrefix(publicPathFunction, false)) return null;
    const text = publicPathFunction
      ? callOf(publicPathFunction, [quoted("", quote), ...pathArgs])
      : publicPathText(publicPathNode, quote);
    if (!text) return null;
    members.push(`publicPath: ${computedText({ text, isDynamic: !!publicPathFunction })}`);
  }

  const emitFile = options.get("emitFile");
  if (emitFile && functionOf(emitFile, rootNode)) return null;
  if (emitFile && !emitFile.is("true")) members.push(`emit: ${emitFile.text()}`);
  return members;
}

function dataUrlMembers(options: LoaderOptions, context: ConfigContext): string[] | null {
  const { quote } = context;
  const members: string[] = [];
  const mimetypeNode = options.get("mimetype");
  const mimetype = mimetypeNode && !mimetypeNode.is("true") ? staticString(mimetypeNode) : undefined;
  if (mimetype === null || mimetype === "") return null;
  if (mimetype) members.push(`mimetype: ${quoted(mimetype, quote)}`);
  const encoding = options.get("encoding");
  const isPlain = !!encoding?.is("false");
  if (encoding && !isPlain && !encoding.is("true") && staticString(encoding) !== "base64") {
    return null;
  }
  if (isPlain) members.push("encoding: false");

  const generator = options.get("generator");
  if (!generator) return members.length ? [`dataUrl: { ${members.join(", ")} }`] : [];
  const fn = functionOf(generator, context.rootNode);
  if (!fn) return null;
  if (fn.params.length < 2) return [`dataUrl: ${generator.text()}`];
  // webpack doesn't pass the type it finds from the extension.
  const call = callOf(fn, [
    "content",
    mimetype ? quoted(mimetype, quote) : null,
    quoted(isPlain ? "" : "base64", quote),
    resourcePath(context),
  ]);
  if (!call) return null;
  const params = call.includes("module") ? "(content, { module })" : "(content)";
  return [`dataUrl: ${params} => ${call}`];
}

// The options url-loader hands to file-loader for files over the limit.
function fallbackOptions(options: LoaderOptions, rootNode: SgNode<Js>): LoaderOptions | null {
  const merged: LoaderOptions = new Map(
    [...options].filter(([name]) => name === "esModule" || !URL_OPTIONS.includes(name)),
  );
  const fallback = options.get("fallback");
  if (!fallback) return merged;
  const use = loaderUseOf(fallback, rootNode);
  if (use?.loader !== "file-loader" || !use.options) return null;
  for (const [name, value] of use.options) merged.set(name, value);
  return merged;
}

function typeProperty(type: string, quote: string): RuleProperty {
  return ["type", quoted(type, quote)];
}

function urlProperties(options: LoaderOptions, context: ConfigContext): RuleProperty[] | null {
  if (!hasOnly(options, [...URL_OPTIONS, ...FILE_OPTIONS])) return null;
  const { quote, rootNode } = context;
  const limit = options.get("limit");
  if (limit?.is("false")) {
    const fileOptions = fallbackOptions(options, rootNode);
    const generator = fileOptions && fileGenerator(fileOptions, context);
    return (
      generator && [typeProperty("asset/resource", quote), ...objectProperty("generator", generator)]
    );
  }
  const dataUrl = dataUrlMembers(options, context);
  if (!dataUrl) return null;
  // Without a limit nothing is written to disk, so the file options are unused.
  if (!limit || limit.is("true")) {
    return [typeProperty("asset/inline", quote), ...objectProperty("generator", dataUrl)];
  }
  const maxSize = maxSizeText(limit, rootNode);
  const fileOptions = fallbackOptions(options, rootNode);
  const generator = fileOptions && fileGenerator(fileOptions, context);
  if (!maxSize || !generator) return null;
  return [
    typeProperty("asset", quote),
    ["parser", `{ dataUrlCondition: { maxSize: ${maxSize} } }`],
    ...objectProperty("generator", [...dataUrl, ...generator]),
  ];
}

// The rule properties that replace the loader, or null when webpack can't do
// the same.
export function assetModuleProperties(
  use: LoaderUse,
  context: ConfigContext,
): RuleProperty[] | null {
  const { loader, options } = use;
  if (!options) return null;
  if (loader === "raw-loader") {
    return hasOnly(options, ["esModule"]) ? [typeProperty("asset/source", context.quote)] : null;
  }
  if (loader === "url-loader") return urlProperties(options, context);
  const generator = fileGenerator(options, context);
  return (
    generator && [
      typeProperty("asset/resource", context.quote),
      ...objectProperty("generator", generator),
    ]
  );
}
