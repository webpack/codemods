import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  collectModuleBindings,
  findPair,
  sameSyntax,
  staticString,
} from "@webpack/codemod-utils";

import {
  type Migration,
  definesProperty,
  hasSpread,
  membersOf,
  pairRule,
  pluginReferenceRule,
  propertyIndent,
  readOptions,
  readPluginList,
  reindent,
  replacePluginCalls,
  withComment,
} from "./plugin-calls";

const PACKAGE_NAME = "webpack-node-externals";
// `whitelist` is the name `allowlist` had before version 2.
const ALLOWLIST_OPTIONS = ["allowlist", "whitelist"];
// These name the folders to list. The preset resolves each request instead.
const FOLDER_OPTIONS = ["modulesDir", "additionalModuleDirs"];
// Only tells package folders from other files while listing them.
const IGNORED_OPTIONS = ["binaryDirs"];

interface Externals {
  allowlist: SgNode<Js> | null;
  dropped: string[];
}

// A configuration that sets `output.module` or `experiments.outputModule`.
const EMITS_MODULES: Rule<Js> = {
  any: [
    ["output", "module"],
    ["experiments", "outputModule"],
  ].map(([section, name]) => ({
    has: {
      ...pairRule(section),
      all: [
        {
          has: {
            field: "value",
            kind: "object",
            has: { ...pairRule(name), all: [{ has: { field: "value", kind: "true" } }] },
          },
        },
      ],
    },
  })),
};

// The preset only takes an array; the plugin also takes a single entry.
const READABLE_ALLOWLIST: Rule<Js> = {
  any: [
    { kind: "array" },
    { kind: "string" },
    { kind: "regex" },
    { kind: "arrow_function" },
    { kind: "function_expression" },
  ],
};

// What a `nodeExternals(...)` call asks for, or null when the preset can't
// reproduce it.
function readExternals(call: SgNode<Js>, config: SgNode<Js>): Externals | null {
  const options = readOptions(call.field("arguments"));
  if (!options) return null;
  const externals: Externals = { allowlist: null, dropped: [] };
  for (const [name, value] of options) {
    if (ALLOWLIST_OPTIONS.includes(name)) {
      if (externals.allowlist || !value.matches({ rule: READABLE_ALLOWLIST })) return null;
      externals.allowlist = value;
    } else if (name === "importType") {
      // The preset follows the module format of the output.
      if (staticString(value) !== "commonjs" || config.matches({ rule: EMITS_MODULES })) return null;
    } else if (FOLDER_OPTIONS.includes(name)) {
      externals.dropped.push(name);
    } else if (!IGNORED_OPTIONS.includes(name)) {
      return null;
    }
  }
  return externals;
}

function sameAllowlist(left: Externals, right: Externals): boolean {
  if (!left.allowlist || !right.allowlist) return left.allowlist === right.allowlist;
  return sameSyntax(left.allowlist, right.allowlist);
}

export function nodeExternalsMigration(editor: ConfigEditor): Migration {
  const bindings = collectModuleBindings(editor.rootNode, PACKAGE_NAME);
  const pluginCall: Rule<Js> = {
    kind: "call_expression",
    has: { field: "function", ...pluginReferenceRule(PACKAGE_NAME, bindings, ["default"]) },
  };

  const migrate = (pair: SgNode<Js>): boolean => {
    const config = pair.parent();
    const value = pair.field("value");
    // A spread may carry its own `externals` or `externalsPresets`.
    if (!config?.is("object") || !value || hasSpread(config)) return false;
    const list = readPluginList(value, pluginCall);
    if (!list.matches.length) return false;

    const calls = list.matches.map(({ call }) => readExternals(call, config));
    const [first] = calls;
    // Several calls cover several folders. A request stays bundled only when
    // every call allows it, so they merge only when they allow the same ones.
    if (!first || !calls.every((call) => call !== null && sameAllowlist(call, first))) return false;

    const presets = findPair(config, "externalsPresets")?.field("value");
    if (presets) {
      if (!presets.is("object") || hasSpread(presets) || definesProperty(presets, "nodeModules")) {
        return false;
      }
    } else if (definesProperty(config, "externalsPresets")) {
      return false;
    }

    const dropped = [...new Set(calls.flatMap((call) => call?.dropped ?? []))];
    const comment = dropped.length
      ? `Review: removed ${dropped.join(", ")}, webpack now externalizes every package it resolves inside a node_modules folder`
      : null;
    const nodeModules = (indent: string): string => {
      if (!first.allowlist) return "nodeModules: true";
      const text = reindent(editor, first.allowlist, indent);
      return `nodeModules: { allowlist: ${first.allowlist.is("array") ? text : `[${text}]`} }`;
    };

    if (!presets) {
      const indent = propertyIndent(editor, pair);
      const property = `externalsPresets: { ${nodeModules(indent ?? "")} }`;
      replacePluginCalls(editor, pair, list, withComment(property, comment, indent));
      return true;
    }
    if (list.hasOthers) {
      for (const { element } of list.matches) editor.markForRemoval(element);
    } else {
      editor.markForRemoval(pair);
    }
    const multiline = membersOf(presets).length > 0 && presets.text().includes("\n");
    editor.insertIntoObject(presets, (indent) => [
      withComment(nodeModules(indent), comment, multiline ? indent : null),
    ]);
    return true;
  };

  return {
    packageName: PACKAGE_NAME,
    bindings,
    run: () =>
      editor.rootNode
        .findAll({ rule: { ...pairRule("externals"), inside: { kind: "object" } } })
        .map(migrate)
        .includes(true),
  };
}
