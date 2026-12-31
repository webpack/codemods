import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import {
  ConfigEditor,
  findPair,
  keyName,
  namedChildren,
  pairsOf,
  staticString,
  unwrapFilterCall,
} from "@webpack/codemod-utils";
import { parse } from "codemod:ast-grep";

import { type ConfigContext, assetModuleProperties } from "./asset-module";
import { migrateChains } from "./chain";
import { type FileRule, fileRuleOf } from "./file-rules";
import { HTML_SAMPLES, buildsHtml, matchesFiles } from "./html";
import { type AssetLoader, type LoaderUse, loaderUseOf, mentionedLoaders } from "./loaders";
import { pageRegex, pagesOf } from "./pages";
import { migrateRequests } from "./requests";
import { constantOf, indentOf, withoutComments } from "./resolve";
import { recordRules, recordUsage } from "./usage-state";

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

// A rule, and not a `use` entry, which has a `loader` as well.
function isRule(node: SgNode<Js>): boolean {
  if (CONDITIONS.some((name) => findPair(node, name))) return true;
  if (findPair(node, "use")) return true;
  const list = node.parent();
  const owner = list?.is("array") ? list.parent() : null;
  return !!owner?.is("pair") && ["rules", "oneOf"].includes(keyName(owner) ?? "");
}

// Whether the rule applies to one of the files, as far as it can be known.
function mayMatch(rule: SgNode<Js>, files: string[]): boolean {
  return (
    matchesFiles(findPair(rule, "test")?.field("value"), files, true) &&
    !matchesFiles(findPair(rule, "exclude")?.field("value"), files, false)
  );
}

// Pages and templates are compiled as modules, so they can't be assets. Returns
// those the rule has to exclude, or null when it has to stay.
function pagesToExclude(
  rule: SgNode<Js>,
  loader: AssetLoader,
  pages: string[] | null,
): string[] | null {
  if (!mayMatch(rule, [...HTML_SAMPLES, ...(pages ?? [])])) return [];
  // The other loaders gave the plugin something that isn't the template.
  if (loader !== "raw-loader") return null;
  return pages && pages.filter((page) => mayMatch(rule, [page]));
}

function migrateRule(
  editor: ConfigEditor,
  rule: SgNode<Js>,
  context: Omit<ConfigContext, "quote">,
  pages: string[] | null,
  hasPages: boolean,
): LoaderUse | null {
  // A spread or a shorthand could hold any of the keys below.
  const members = withoutComments(namedChildren(rule)).filter((member) => !member.is("pair"));
  const known = findPair(rule, "loader") ? [...CONDITIONS, "options"] : CONDITIONS;
  if (members.some((member) => !known.includes(member.text()))) return null;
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
  const use = target && loaderUseOf(target, context.rootNode);
  if (!use) return null;
  const remaining = entries.slice(1);
  const usesAssetLoader = (entry: SgNode<Js>): boolean => {
    const constant = entry.is("identifier") ? constantOf(entry.text(), context.rootNode) : null;
    return mentionedLoaders(constant ?? entry).length > 0;
  };
  if (remaining.some(usesAssetLoader)) return null;
  const excluded = hasPages ? pagesToExclude(rule, use.loader, pages) : [];
  // The remaining loaders could be there for the page.
  if (!excluded || (excluded.length && remaining.length)) return null;

  const loaderString = [target, ...use.declarators]
    .flatMap((node) => node.findAll({ rule: { kind: "string" } }))
    .find((node) => node.text().includes(use.loader));
  const quote = loaderString?.text().startsWith("'") ? "'" : '"';
  const properties = assetModuleProperties(use, { ...context, quote })?.map(
    ([name, text]) => `${name}: ${text}`,
  );
  if (!properties) return null;
  if (excluded.length) {
    const regexes = [...new Set(excluded)].map(pageRegex);
    const exclude = findPair(rule, "exclude")?.field("value");
    if (exclude) {
      const items = exclude.is("array") ? withoutComments(namedChildren(exclude)) : [exclude];
      const texts = [...items.map((item) => item.text()), ...regexes];
      editor.replace(exclude, `[${texts.join(", ")}]`);
    } else if (members.some((member) => member.text() === "exclude")) {
      return null;
    } else {
      properties.unshift(`exclude: ${regexes.length > 1 ? `[${regexes.join(", ")}]` : regexes[0]}`);
    }
  }

  const isMultiline = rule.text().includes("\n");
  const separator = isMultiline ? `,\n${indentOf(replaced, editor.source)}` : ", ";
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
  const options = usePair
    ? undefined
    : (findPair(rule, "options") ?? members.find((member) => member.text() === "options"));
  if (options) editor.markForRemoval(options);
  return use;
}

// Drops a variable whose options are now in the rules, unless something else
// uses it.
function removeOptionsVariable(editor: ConfigEditor, declarator: SgNode<Js>): void {
  const statement = declarator.parent();
  const name = declarator.field("name")?.text();
  if (!statement || !name || statement.parent()?.is("export_statement")) return;
  const count = namedChildren(statement).filter((child) => child.is("variable_declarator")).length;
  if (count === 1) editor.removeBindingIfUnused({ name, statement });
}

export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const rootNode = root.root();
  const mentioned = mentionedLoaders(rootNode);
  const editor = new ConfigEditor(rootNode);
  const filename = root.filename();
  const context = {
    rootNode,
    hasAssetModuleFilename: editor.source.includes("assetModuleFilename"),
    isTypeScript: [".ts", ".mts", ".cts", ".tsx"].some((extension) => filename.endsWith(extension)),
  };
  const hasPages = buildsHtml(rootNode);
  const pages = hasPages ? pagesOf(rootNode) : [];
  const { uses, rules } = migrateChains(editor, context);
  for (const node of rootNode.findAll({ rule: { kind: "object", has: { kind: "pair" } } })) {
    if (!pairsOf(node).some((pair) => ["use", "loader"].includes(keyName(pair) ?? ""))) continue;
    if (!isRule(node)) continue;
    const use = mentioned.length
      ? migrateRule(editor, node, context, pages, hasPages)
      : null;
    if (use) uses.push(use);
    const rule: FileRule | null = fileRuleOf(node, use ?? undefined);
    if (rule) rules.push(rule);
  }
  recordRules(rules);
  if (!mentioned.length) return null;
  const requests = migrateRequests(editor, context.isTypeScript);
  editor.finalizeRemovals();
  for (const declarator of new Set(uses.flatMap((use) => use.declarators))) {
    removeOptionsVariable(editor, declarator);
  }

  if (!uses.length && !requests.length) {
    recordUsage(filename, { migrated: [], mentioned });
    return null;
  }
  const output = editor.commit();
  recordUsage(filename, {
    migrated: [...new Set([...uses.map((use) => use.loader), ...requests])],
    mentioned: mentionedLoaders(parse<Js>("typescript", output).root()),
  });
  return output;
}
