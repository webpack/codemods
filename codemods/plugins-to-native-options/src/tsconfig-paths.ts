import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, collectModuleBindings, staticString } from "@webpack/codemod-utils";

import {
  type Migration,
  definesProperty,
  hasSpread,
  pairRule,
  pluginReferenceRule,
  propertyIndent,
  readOptions,
  readPluginList,
  reindent,
  replacePluginCalls,
} from "./plugin-calls";

const PACKAGE_NAME = "tsconfig-paths-webpack-plugin";
const EXPORT_NAMES = ["TsconfigPathsPlugin", "default"];
// Logging of the plugin itself, and copies of `resolve.extensions` and
// `resolve.mainFields`, which webpack reads directly.
const IGNORED_OPTIONS = [
  "colors",
  "extensions",
  "logInfoToStdOut",
  "logLevel",
  "mainFields",
  "silent",
];

const ABSOLUTE_FOLDER: Rule<Js> = {
  any: [
    { pattern: "__dirname" },
    { pattern: "import.meta.dirname" },
    { pattern: "process.cwd()" },
  ],
};

// Expressions that certainly evaluate to an absolute path. Webpack resolves a
// relative one from the importing file, the plugin from the cwd.
const ABSOLUTE_PATH: Rule<Js> = {
  any: [
    {
      kind: "template_string",
      has: { kind: "template_substitution", nthChild: 1, has: ABSOLUTE_FOLDER },
    },
    { kind: "binary_expression", pattern: "$FOLDER + $REST" },
    { pattern: "path.resolve($$$ARGS)" },
    { pattern: "require.resolve($$$ARGS)" },
    { pattern: "path.join($FOLDER, $$$REST)" },
    { pattern: "join($FOLDER, $$$REST)" },
    { pattern: "resolve($FOLDER, $$$REST)" },
  ],
};

function isAbsolutePath(node: SgNode<Js>): boolean {
  const literal = staticString(node);
  if (literal !== null) {
    const windowsDrive = literal[1] === ":" && (literal[2] === "/" || literal[2] === "\\");
    return literal.startsWith("/") || windowsDrive;
  }
  return node.matches({ rule: ABSOLUTE_PATH, constraints: { FOLDER: ABSOLUTE_FOLDER } });
}

// The value `resolve.tsconfig` takes for the plugin's options, or null when it
// has no equivalent.
function tsconfigValue(editor: ConfigEditor, call: SgNode<Js>, indent: string): string | null {
  const options = readOptions(call.field("arguments"));
  if (!options) return null;
  let result = "true";
  for (const [name, value] of options) {
    if (name === "configFile") {
      if (!isAbsolutePath(value)) return null;
      result = reindent(editor, value, indent);
    } else if (!IGNORED_OPTIONS.includes(name)) {
      return null;
    }
  }
  return result;
}

export function tsconfigPathsMigration(editor: ConfigEditor): Migration {
  const bindings = [
    ...collectModuleBindings(editor.rootNode, PACKAGE_NAME),
    ...collectModuleBindings(editor.rootNode, PACKAGE_NAME, "TsconfigPathsPlugin"),
  ];
  const reference = pluginReferenceRule(PACKAGE_NAME, bindings, EXPORT_NAMES);
  const pluginCall: Rule<Js> = {
    kind: "new_expression",
    has: {
      field: "constructor",
      any: [reference, { kind: "parenthesized_expression", has: reference }],
    },
  };

  const migrate = (pair: SgNode<Js>): boolean => {
    const resolve = pair.parent();
    const value = pair.field("value");
    if (!value || !resolve) return false;
    if (hasSpread(resolve) || definesProperty(resolve, "tsconfig")) return false;
    const list = readPluginList(value, pluginCall);
    // Several instances read several files; the option takes one.
    if (list.matches.length !== 1) return false;
    const tsconfig = tsconfigValue(editor, list.matches[0].call, propertyIndent(editor, pair) ?? "");
    if (tsconfig === null) return false;
    replacePluginCalls(editor, pair, list, `tsconfig: ${tsconfig}`);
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
            // In the root `plugins` it does nothing: it is a resolver plugin.
            inside: { kind: "object", inside: pairRule("resolve") },
          },
        })
        .map(migrate)
        .includes(true),
  };
}
