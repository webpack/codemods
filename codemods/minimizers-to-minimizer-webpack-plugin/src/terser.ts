import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  type ModuleBinding,
  collectModuleBindings,
  findPair,
} from "@webpack/codemod-utils";
import { NEW_NAME, findNames, findRequests, replaceRequest } from "@webpack/minimizer-utils";

import { TERSER_PACKAGE } from "./packages";

const OLD_NAMES = ["TerserPlugin", "TerserWebpackPlugin", "TerserJSPlugin", "TerserJsPlugin"];
// Options of the webpack 4 versions, which the renamed package never had.
const LEGACY_OPTIONS = ["cache", "chunkFilter", "sourceMap", "warningsFilter"];

export interface TerserMigration {
  migrated: boolean;
  // What the file calls the plugin afterwards, when it has one name for it.
  name?: string;
}

// Rename the import and its uses, when the new name is free and the old one
// isn't part of what the file exports. Returns the name the file ends up with.
function renameBinding(editor: ConfigEditor, oldName: string): string {
  if (findNames(editor.rootNode, NEW_NAME).length) return oldName;
  const uses = findNames(editor.rootNode, oldName);
  const exported: Rule<Js> = {
    any: [
      { inside: { kind: "export_specifier" } },
      { inside: { kind: "variable_declarator", inside: { kind: "lexical_declaration", inside: { kind: "export_statement" } } } },
    ],
  };
  if (uses.some((node) => node.matches({ rule: exported }))) return oldName;
  for (const node of uses) {
    const isShorthand =
      node.is("shorthand_property_identifier") || node.is("shorthand_property_identifier_pattern");
    editor.replace(node, isShorthand ? `${oldName}: ${NEW_NAME}` : NEW_NAME);
  }
  return NEW_NAME;
}

// The options object of each `new TerserPlugin({ … })`.
function findOptions(rootNode: SgNode<Js>, bindings: ModuleBinding[]): SgNode<Js>[] {
  const requests = [`require("${TERSER_PACKAGE}")`, `require('${TERSER_PACKAGE}')`];
  // ast-grep reads `$NAME` as a metavariable, which would match any constructor.
  const names = bindings.map(({ name }) => name).filter((name) => !name.startsWith("$"));
  const references = [...names, ...requests].flatMap((reference) => [
    { pattern: reference },
    { pattern: `${reference}.default` },
  ]);
  const plugin: Rule<Js> = {
    any: [...references, { kind: "parenthesized_expression", has: { any: references } }],
  };
  return rootNode.findAll({
    rule: {
      kind: "object",
      inside: {
        kind: "arguments",
        // `{ … } as Options` puts the object one level deeper.
        inside: { kind: "new_expression", has: { field: "constructor", ...plugin } },
        stopBy: { not: { kind: "as_expression" } as unknown as Rule<Js> },
      },
    },
  });
}

export function migrateTerser(editor: ConfigEditor): TerserMigration {
  const requests = findRequests(editor.rootNode, TERSER_PACKAGE);
  if (!requests.length) return { migrated: false };
  const bindings = collectModuleBindings(editor.rootNode, TERSER_PACKAGE);
  const options = findOptions(editor.rootNode, bindings);
  // A webpack 4 setup: it has to move to webpack 5 first.
  if (options.some((object) => LEGACY_OPTIONS.some((name) => findPair(object, name)))) {
    return { migrated: false };
  }

  // The minify functions (`swcMinify`, `esbuildMinify`, …) have the same names
  // in the new package, so they only need the module to change.
  for (const request of requests) replaceRequest(editor, request);
  for (const object of options) {
    // `terserOptions` is a deprecated alias.
    const key = findPair(object, "terserOptions")?.field("key");
    if (key && !findPair(object, "minimizerOptions")) editor.replace(key, "minimizerOptions");
  }
  if (bindings.length !== 1) return { migrated: true };
  const [{ name }] = bindings;
  return { migrated: true, name: OLD_NAMES.includes(name) ? renameBinding(editor, name) : name };
}
