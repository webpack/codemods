import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  type ModuleBinding,
  findPair,
  lineIndent,
  unwrapFilterCall,
} from "@webpack/codemod-utils";

import { cleanOption } from "./clean";
import { copyOption } from "./copy";
import {
  type Migration,
  definesProperty,
  hasSpread,
  membersOf,
  pairRule,
  propertyIndent,
  replacePluginCalls,
  unwrapExpression,
} from "./plugin-calls";
import { type StaticPath, readStaticPath } from "./static-path";

// A plugin replaced by a property of `output`.
export interface OutputOption {
  packageName: string;
  bindings: ModuleBinding[];
  // The property of `output`.
  name: string;
  // Null when the elements of `plugins` don't hold the plugin, or it can't be
  // migrated.
  read(elements: SgNode<Js>[], outputPath: StaticPath | null): OutputProperty | null;
}

export interface OutputProperty {
  // The element of `plugins` it replaces.
  element: SgNode<Js>;
  // The source of the property. The indentation is null on a single line.
  write(indent: string | null): string;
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

// Migrates the plugins of one configuration together, since all of them edit
// the same `plugins` and `output`. Returns the options it could migrate.
function migrateConfig(
  editor: ConfigEditor,
  pair: SgNode<Js>,
  options: OutputOption[],
): OutputOption[] {
  const config = pair.parent();
  const value = pair.field("value");
  if (!config || !value) return [];
  const output = findPair(config, "output");
  const outputObject = output?.field("value");
  if (isAffectedBySpread(config, output)) return [];
  if (output ? !outputObject?.is("object") : definesProperty(config, "output")) return [];

  const plugins = unwrapFilterCall(unwrapExpression(value));
  const elements = plugins.is("array") ? membersOf(plugins) : [plugins];
  const pathValue = outputObject && findPair(outputObject, "path")?.field("value");
  const outputPath = pathValue ? readStaticPath(pathValue) : null;
  const found = options.flatMap((option) => {
    if (outputObject && definesProperty(outputObject, option.name)) return [];
    const property = option.read(elements, outputPath);
    return property ? [{ option, property }] : [];
  });
  if (!found.length) return [];

  // Dropping `plugins` would uncover the one a spread brings.
  const isSpread = hasSpread(config);
  if (isSpread && !plugins.is("array")) return [];
  const list = {
    matches: found.map(({ property: { element } }) => ({ element, call: element })),
    hasOthers: isSpread || found.length < elements.length,
  };
  const write = (indent: string | null): string[] =>
    found.map(({ property }) => property.write(indent));

  if (outputObject) {
    const removed = list.hasOthers ? list.matches.map(({ element }) => element) : [pair];
    for (const node of removed) editor.markForRemoval(node);
    const isMultiline = membersOf(outputObject).length > 0 && outputObject.text().includes("\n");
    editor.insertIntoObject(outputObject, (indent) => write(isMultiline ? indent : null));
  } else {
    const indent = propertyIndent(editor, pair);
    let property = `output: { ${write(null).join(", ")} }`;
    if (indent !== null) {
      const outer = lineIndent(editor.source, config.range().start.index);
      const inner = indent + (indent.slice(outer.length) || "  ");
      const lines = write(inner).map((text) => `${inner}${text},\n`);
      property = `output: {\n${lines.join("")}${indent}}`;
    }
    replacePluginCalls(editor, pair, list, property);
  }
  return found.map(({ option }) => option);
}

export function outputMigrations(editor: ConfigEditor): Migration[] {
  const options = [cleanOption(editor), copyOption(editor)];
  let migrated: Set<OutputOption> | null = null;
  const migrateAll = (): Set<OutputOption> =>
    new Set(
      editor.rootNode
        .findAll({
          rule: {
            ...pairRule("plugins"),
            // In CRACO's `webpack` section, `output` would be ignored.
            inside: { kind: "object", not: { inside: pairRule("webpack") } },
          },
        })
        .flatMap((pair) => migrateConfig(editor, pair, options)),
    );
  return options.map((option) => ({
    packageName: option.packageName,
    bindings: option.bindings,
    run: () => {
      migrated ??= migrateAll();
      return migrated.has(option);
    },
  }));
}
