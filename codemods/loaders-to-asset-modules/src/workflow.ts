import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import {
  ConfigEditor,
  findPair,
  keyName,
  lineIndent,
  namedChildren,
  pairsOf,
  staticString,
  unwrapFilterCall,
} from "@webpack/codemod-utils";
import { parse } from "codemod:ast-grep";

import { type ConfigContext, assetModuleProperties } from "./asset-module";
import { ASSET_LOADERS, type AssetLoader, loaderUseOf, withoutComments } from "./loaders";
import { recordUsage } from "./usage-state";

const CONDITIONS = [
  "test",
  "include",
  "exclude",
  "resource",
  "resourceQuery",
  "issuer",
  "mimetype",
  "dependency",
  "scheme",
];
// Settings of the asset module itself, or nested rules with their own loaders.
const CONFLICTING_KEYS = ["parser", "generator", "loaders", "query", "rules", "oneOf"];
const HTML_SAMPLES = ["index.html", "index.htm", "index.ejs"];

function mentionedLoaders(rootNode: SgNode<Js>): AssetLoader[] {
  const texts = rootNode
    .findAll({ rule: { kind: "string_fragment" } })
    .map((fragment) => fragment.text());
  return ASSET_LOADERS.filter((name) => texts.some((text) => text.includes(name)));
}

// A rule, and not a `use` entry, which has a `loader` as well.
function isRule(node: SgNode<Js>): boolean {
  if (CONDITIONS.some((name) => findPair(node, name))) return true;
  if (findPair(node, "use")) return true;
  const list = node.parent();
  const owner = list?.is("array") ? list.parent() : null;
  return !!owner?.is("pair") && ["rules", "oneOf"].includes(keyName(owner) ?? "");
}

function matchesHtml(condition: SgNode<Js> | null | undefined, whenUnreadable: boolean): boolean {
  if (!condition) return whenUnreadable;
  if (condition.is("array")) {
    return withoutComments(namedChildren(condition)).some((item) =>
      matchesHtml(item, whenUnreadable),
    );
  }
  if (!condition.is("regex")) return whenUnreadable;
  try {
    const flags = condition.field("flags")?.text() ?? "";
    const regex = new RegExp(condition.field("pattern")?.text() ?? "", flags);
    return HTML_SAMPLES.some((file) => regex.test(file));
  } catch {
    return whenUnreadable;
  }
}

// html-webpack-plugin compiles its template as a module, and fails when a rule
// makes it an asset.
function mayMatchTemplate(rule: SgNode<Js>): boolean {
  return (
    matchesHtml(findPair(rule, "test")?.field("value"), true) &&
    !matchesHtml(findPair(rule, "exclude")?.field("value"), false)
  );
}

function migrateRule(
  editor: ConfigEditor,
  rule: SgNode<Js>,
  context: Omit<ConfigContext, "quote">,
  usesHtmlPlugin: boolean,
): AssetLoader | null {
  // A spread or a shorthand could hold any of the keys below.
  const members = withoutComments(namedChildren(rule));
  if (members.some((member) => !member.is("pair") && !CONDITIONS.includes(member.text()))) {
    return null;
  }
  if (CONFLICTING_KEYS.some((name) => findPair(rule, name))) return null;
  const typePair = findPair(rule, "type");
  if (typePair && staticString(typePair.field("value")) !== "javascript/auto") return null;

  const usePair = findPair(rule, "use");
  const loaderPair = findPair(rule, "loader");
  const replaced = usePair ?? loaderPair;
  const value = usePair?.field("value");
  if (!replaced || (usePair && (loaderPair || !value))) return null;

  // Loaders run from last to first, so only the first one makes the module.
  const list = value ? unwrapFilterCall(value) : null;
  const entries = list?.is("array") ? withoutComments(namedChildren(list)) : [];
  const target = list?.is("array") ? entries[0] : (value ?? rule);
  const use = target && loaderUseOf(target);
  if (!use) return null;
  const remaining = entries.slice(1);
  if (remaining.some((entry) => mentionedLoaders(entry).length)) return null;
  if (usesHtmlPlugin && mayMatchTemplate(rule)) return null;

  const loaderString = target
    .findAll({ rule: { kind: "string" } })
    .find((node) => node.text().includes(use.loader));
  const quote = loaderString?.text().startsWith("'") ? "'" : '"';
  const properties = assetModuleProperties(use, { ...context, quote });
  if (!properties) return null;

  const isMultiline = rule.text().includes("\n");
  const separator = isMultiline
    ? `,\n${lineIndent(editor.source, replaced.range().start.index)}`
    : ", ";
  if (remaining.length) {
    const start = replaced.range().start.index;
    editor.addEdit({
      startPos: start,
      endPos: start,
      insertedText: [...properties, ""].join(separator).replaceAll("\n", editor.eol),
    });
    editor.markForRemoval(target);
  } else {
    editor.replace(replaced, properties.join(separator));
  }
  if (typePair) editor.markForRemoval(typePair);
  const optionsPair = usePair ? undefined : findPair(rule, "options");
  if (optionsPair) editor.markForRemoval(optionsPair);
  return use.loader;
}

export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const rootNode = root.root();
  const mentioned = mentionedLoaders(rootNode);
  if (!mentioned.length) return null;

  const editor = new ConfigEditor(rootNode);
  const context = {
    rootNode,
    hasAssetModuleFilename: editor.source.includes("assetModuleFilename"),
  };
  const usesHtmlPlugin = editor.source.includes("html-webpack-plugin");
  const migrated = new Set<AssetLoader>();
  for (const node of rootNode.findAll({ rule: { kind: "object", has: { kind: "pair" } } })) {
    if (!pairsOf(node).some((pair) => ["use", "loader"].includes(keyName(pair) ?? ""))) continue;
    if (!isRule(node)) continue;
    const loader = migrateRule(editor, node, context, usesHtmlPlugin);
    if (loader) migrated.add(loader);
  }
  editor.finalizeRemovals();

  if (!migrated.size) {
    recordUsage(root.filename(), { migrated: [], mentioned });
    return null;
  }
  const output = editor.commit();
  recordUsage(root.filename(), {
    migrated: [...migrated],
    mentioned: mentionedLoaders(parse<Js>("typescript", output).root()),
  });
  return output;
}
