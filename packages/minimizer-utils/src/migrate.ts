import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  collectModuleBindings,
  findPair,
  keyName,
  namedChildren,
} from "@webpack/codemod-utils";

import { MINIMIZER_PACKAGE, NEW_NAME, findNames, findRequests, replaceRequest } from "./bindings";
import type { MinimizerDefinition } from "./definitions";

// The options every plugin shares with the new package. Others, such as the
// `warningsFilter` of the CSS one, have no equivalent.
const SHARED_OPTIONS = ["test", "include", "exclude", "parallel", "minify", "minimizerOptions"];

export interface MinimizerMigration {
  // What the file calls the new plugin.
  name: string;
  // Packages the project now has to install itself, with their ranges.
  dependencies: Record<string, string>;
}

// `new Plugin(…)` whose options can all be read and carried over.
interface PluginCall {
  node: SgNode<Js>;
  options: SgNode<Js> | null;
}

function readCall(node: SgNode<Js>): PluginCall | null {
  const args = node.field("arguments");
  const values = args ? namedChildren(args).filter((child) => !child.is("comment")) : [];
  if (!values.length) return { node, options: null };
  const [options] = values;
  if (values.length > 1 || !options.is("object")) return null;
  const isSupported = namedChildren(options).every((child) => {
    if (child.is("comment")) return true;
    if (child.is("shorthand_property_identifier")) return SHARED_OPTIONS.includes(child.text());
    return child.is("pair") && SHARED_OPTIONS.includes(keyName(child) ?? "");
  });
  return isSupported ? { node, options } : null;
}

function hasOption(options: SgNode<Js>, name: string): boolean {
  return (
    !!findPair(options, name) ||
    namedChildren(options).some(
      (child) => child.is("shorthand_property_identifier") && child.text() === name,
    )
  );
}

// Whether `minify` only names functions of the plugin itself.
function usesOwnFunctions(options: SgNode<Js>, name: string): boolean {
  if (!hasOption(options, "minify")) return true;
  const value = findPair(options, "minify")?.field("value");
  if (!value) return false;
  const functions = value.is("array")
    ? namedChildren(value).filter((child) => !child.is("comment"))
    : [value];
  return functions.every(
    (node) => node.is("member_expression") && node.field("object")?.text() === name,
  );
}

// Rewrite a file's uses of the plugin, or return null and leave them alone when
// one can't be carried over. `loadedName` is what the file calls the new plugin
// if a previous migration already made it load it.
export function migrateMinimizer(
  editor: ConfigEditor,
  definition: MinimizerDefinition,
  loadedName?: string,
): MinimizerMigration | null {
  const { rootNode } = editor;
  const requests = findRequests(rootNode, definition.packageName);
  const bindings = collectModuleBindings(rootNode, definition.packageName);
  // The defaults differ, so every use has to be one that can be rewritten.
  if (requests.length !== 1 || bindings.length !== 1) return null;
  const [binding] = bindings;
  const { name, statement } = binding;
  // `import Plugin, { … }` also brings names this doesn't follow.
  if (statement.find({ rule: { any: [{ kind: "named_imports" }, { kind: "object_pattern" }] } })) {
    return null;
  }

  const declared = statement.range();
  const isInStatement = (node: SgNode<Js>): boolean =>
    node.range().start.index >= declared.start.index && node.range().end.index <= declared.end.index;
  const uses = findNames(rootNode, name).filter((node) => !isInStatement(node));
  const calls: PluginCall[] = [];
  const functions: SgNode<Js>[] = [];
  for (const use of uses) {
    const parent = use.parent();
    const property = parent?.is("member_expression") ? parent.field("property") : null;
    if (parent?.is("new_expression")) {
      const call = readCall(parent);
      if (!call) return null;
      if (call.options && !definition.keepsCustomFunctions && !usesOwnFunctions(call.options, name)) {
        return null;
      }
      calls.push(call);
    } else if (property && definition.functions.has(property.text())) {
      functions.push(property);
    } else {
      return null;
    }
  }
  if (!calls.length) return null;

  const existingName =
    loadedName ?? collectModuleBindings(rootNode, MINIMIZER_PACKAGE)[0]?.name;
  const canRename = definition.names.includes(name) && !findNames(rootNode, NEW_NAME).length;
  const newName = existingName ?? (canRename ? NEW_NAME : name);

  if (newName !== name) {
    for (const use of uses) editor.replace(use, newName);
  }
  for (const property of functions) {
    const renamed = definition.functions.get(property.text());
    if (renamed && renamed !== property.text()) editor.replace(property, renamed);
  }
  const used = new Set(functions.map((property) => property.text()));
  for (const { node, options } of calls) {
    const added: string[] = [];
    if (!options || !hasOption(options, "test")) added.push(`test: ${definition.test}`);
    if (!options || !hasOption(options, "minify")) {
      added.push(`minify: ${newName}.${definition.minify}`);
      used.add(definition.minify);
    }
    if (!added.length) continue;
    const args = node.field("arguments");
    if (options) editor.insertIntoObject(options, () => added);
    else if (args) editor.replace(args, `({ ${added.join(", ")} })`);
    else editor.insertAfter(node, `({ ${added.join(", ")} })`);
  }

  if (existingName) {
    editor.removeBindingIfUnused(binding);
  } else {
    replaceRequest(editor, requests[0]);
    if (newName !== name) {
      for (const node of findNames(statement, name)) editor.replace(node, newName);
    }
  }
  const dependencies = Object.assign({}, ...[...used].map((minify) => definition.dependencies[minify]));
  return { name: newName, dependencies };
}
