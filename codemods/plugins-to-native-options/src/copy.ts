import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, collectModuleBindings, lineIndent } from "@webpack/codemod-utils";

import { rewritePatterns } from "./copy-patterns";
import type { OutputOption } from "./output";
import {
  newPluginRule,
  pluginReferenceRule,
  readOptions,
  reindentText,
  unwrapExpression,
  withComment,
} from "./plugin-calls";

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

export function copyOption(editor: ConfigEditor): OutputOption {
  const bindings = collectModuleBindings(editor.rootNode, PACKAGE_NAME);
  const pluginCall = newPluginRule(pluginReferenceRule(PACKAGE_NAME, bindings, ["default"]));

  return {
    packageName: PACKAGE_NAME,
    bindings,
    name: "copy",
    read: (elements, outputPath) => {
      const calls = elements
        .map((element) => ({ element, call: unwrapExpression(element) }))
        .filter(({ call }) => call.matches({ rule: pluginCall }));
      // Several instances would need their arrays joined.
      if (calls.length !== 1) return null;
      const [{ element, call }] = calls;
      const patterns = patternsOf(call);
      const result = patterns && rewritePatterns(patterns, outputPath);
      if (!patterns || !result) return null;
      return {
        element,
        write: (indent) => {
          const from = lineIndent(editor.source, patterns.range().start.index);
          const property = `copy: ${reindentText(result.text, from, indent ?? "")}`;
          return withComment(property, result.allowsMissing ? MISSING_COMMENT : null, indent);
        },
      };
    },
  };
}
