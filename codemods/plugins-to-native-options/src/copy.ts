import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  collectModuleBindings,
  findPair,
  lineIndent,
} from "@webpack/codemod-utils";

import { type CopyPatterns, rewritePatterns } from "./copy-patterns";
import {
  type Migration,
  definesProperty,
  hasSpread,
  membersOf,
  newPluginRule,
  pairRule,
  pluginReferenceRule,
  propertyIndent,
  readOptions,
  readPluginList,
  reindentText,
  replacePluginCalls,
  withComment,
} from "./plugin-calls";
import { readStaticPath } from "./static-path";

const PACKAGE_NAME = "copy-webpack-plugin";
const MISSING_COMMENT =
  "Review: removed noErrorOnMissing, webpack reports a pattern that matches no file as a warning";

// The `patterns` array of a call. `options` only holds `concurrency`, a limit
// `output.copy` doesn't take.
function patternsOf(call: SgNode<Js>): SgNode<Js> | null {
  const options = readOptions(call.field("arguments"));
  const patterns = options?.get("patterns");
  if (!options || !patterns?.is("array")) return null;
  const known = [...options.keys()].every((name) => name === "patterns" || name === "options");
  return known ? patterns : null;
}

// Whether adding to the object could hide, or be hidden by, what a spread adds.
function isAffectedBySpread(config: SgNode<Js>, output: SgNode<Js> | undefined): boolean {
  if (!hasSpread(config)) return false;
  if (!output) return true;
  return membersOf(config).some(
    (member) =>
      member.is("spread_element") && member.range().start.index > output.range().start.index,
  );
}

export function copyMigration(editor: ConfigEditor): Migration {
  const bindings = collectModuleBindings(editor.rootNode, PACKAGE_NAME);
  const pluginCall = newPluginRule(pluginReferenceRule(PACKAGE_NAME, bindings, ["default"]));

  const migrate = (pair: SgNode<Js>): boolean => {
    const config = pair.parent();
    const value = pair.field("value");
    if (!config || !value) return false;
    const list = readPluginList(value, pluginCall);
    if (!list.matches.length) return false;

    const output = findPair(config, "output");
    const outputObject = output?.field("value");
    if (isAffectedBySpread(config, output)) return false;
    // Dropping `plugins` would uncover the one a spread brings.
    if (hasSpread(config) && !list.hasOthers) return false;
    if (output ? !outputObject?.is("object") : definesProperty(config, "output")) return false;
    if (outputObject && definesProperty(outputObject, "copy")) return false;

    const pathValue = outputObject && findPair(outputObject, "path")?.field("value");
    const outputPath = pathValue ? readStaticPath(pathValue) : null;
    const rewritten: { patterns: SgNode<Js>; result: CopyPatterns }[] = [];
    for (const { call } of list.matches) {
      const patterns = patternsOf(call);
      const result = patterns && rewritePatterns(patterns, outputPath);
      if (!patterns || !result) return false;
      rewritten.push({ patterns, result });
    }
    // Several instances would need their arrays joined.
    if (rewritten.length !== 1) return false;
    const [{ patterns, result }] = rewritten;

    const copyProperty = (indent: string | null): string => {
      const from = lineIndent(editor.source, patterns.range().start.index);
      const property = `copy: ${reindentText(result.text, from, indent ?? "")}`;
      return withComment(property, result.allowsMissing ? MISSING_COMMENT : null, indent);
    };

    if (outputObject) {
      const removed = list.hasOthers ? list.matches.map(({ element }) => element) : [pair];
      for (const node of removed) editor.markForRemoval(node);
      const multiline = membersOf(outputObject).length > 0 && outputObject.text().includes("\n");
      editor.insertIntoObject(outputObject, (indent) => [copyProperty(multiline ? indent : null)]);
      return true;
    }
    const indent = propertyIndent(editor, pair);
    let property = `output: { ${copyProperty(null)} }`;
    if (indent !== null) {
      const outer = lineIndent(editor.source, config.range().start.index);
      const inner = indent + (indent.slice(outer.length) || "  ");
      property = `output: {\n${inner}${copyProperty(inner)},\n${indent}}`;
    }
    replacePluginCalls(editor, pair, list, property);
    return true;
  };

  return {
    packageName: PACKAGE_NAME,
    bindings,
    run: () =>
      editor.rootNode
        .findAll({
          rule: {
            ...pairRule("plugins"),
            // In CRACO's `webpack` section, `output` would be ignored.
            inside: { kind: "object", not: { inside: pairRule("webpack") } },
          },
        })
        .map(migrate)
        .includes(true),
  };
}
