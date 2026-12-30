import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  collectModuleBindings,
  findPair,
  keyName,
  lineIndent,
  namedChildren,
  pairsOf,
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

// `new Plugin(…)` whose options can all be carried over.
interface PluginCall {
  node: SgNode<Js>;
  // The literal options, if any.
  options: SgNode<Js> | null;
  // Options kept elsewhere: `new Plugin(options)`.
  reference: SgNode<Js> | null;
}

const REFERENCE_KINDS = ["identifier", "member_expression", "call_expression"];

// Whether an object only has options the new package shares, as far as it shows.
function hasSharedOptions(object: SgNode<Js>): boolean {
  return namedChildren(object).every((child) => {
    if (child.is("comment") || child.is("spread_element")) return true;
    if (child.is("shorthand_property_identifier")) return SHARED_OPTIONS.includes(child.text());
    return child.is("pair") && SHARED_OPTIONS.includes(keyName(child) ?? "");
  });
}

// The objects assigned to a variable where the file declares it.
function declaredObjects(reference: SgNode<Js>): SgNode<Js>[] {
  return reference
    .getRoot()
    .root()
    .findAll({ rule: { kind: "variable_declarator" } })
    .filter((declarator) => declarator.field("name")?.text() === reference.text())
    .map((declarator) => declarator.field("value"))
    .filter((value): value is SgNode<Js, "object"> => !!value?.is("object"));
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

// Whether every value is `{ implementation: Plugin.someMinify, options }`.
function hasOwnDescriptors(value: SgNode<Js>, name: string): boolean {
  const descriptors = value.is("array")
    ? namedChildren(value).filter((child) => !child.is("comment"))
    : [value];
  return descriptors.every((descriptor) => {
    if (!descriptor.is("object")) return false;
    const implementation = findPair(descriptor, "implementation")?.field("value");
    if (!implementation?.is("member_expression")) return false;
    if (implementation.field("object")?.text() !== name) return false;
    return namedChildren(descriptor).every((child) => {
      if (child.is("comment")) return true;
      const key = child.is("pair") ? keyName(child) : child.text();
      return key === "implementation" || key === "options";
    });
  });
}

// Options with another shape: each one has to be a known one, written in place.
function readReshapedOptions(
  options: SgNode<Js>,
  name: string,
  { names, dropped, descriptors, filesOnly }: NonNullable<MinimizerDefinition["options"]>,
): boolean {
  const value = findPair(options, descriptors)?.field("value");
  if (!value || !hasOwnDescriptors(value, name)) return false;
  const skipsInlined = !!findPair(options, "loader")?.field("value")?.is("false");
  const functions = value
    .findAll({ rule: { kind: "member_expression" } })
    .filter((node) => node.field("object")?.text() === name)
    .map((node) => node.field("property")?.text() ?? "");
  if (!skipsInlined && functions.some((minify) => filesOnly.includes(minify))) return false;
  return namedChildren(options).every((child) => {
    if (child.is("comment")) return true;
    const key = child.is("pair") ? keyName(child) : null;
    return key !== null && (names.has(key) || dropped.includes(key));
  });
}

function readCall(
  node: SgNode<Js>,
  name: string,
  definition: MinimizerDefinition,
): PluginCall | null {
  const { keepsCustomFunctions } = definition;
  const args = node.field("arguments");
  const values = args ? namedChildren(args).filter((child) => !child.is("comment")) : [];
  const [value] = values;
  if (values.length > 1) return null;
  if (definition.options) {
    const isSupported = value?.is("object") && readReshapedOptions(value, name, definition.options);
    return isSupported ? { node, options: value, reference: null } : null;
  }
  if (!value) return { node, options: null, reference: null };
  const isSupported = (object: SgNode<Js>): boolean =>
    hasSharedOptions(object) && (keepsCustomFunctions || usesOwnFunctions(object, name));
  if (value.is("object")) {
    const spreads = namedChildren(value)
      .filter((child) => child.is("spread_element"))
      .flatMap((spread) => namedChildren(spread));
    const objects = [value, ...spreads.flatMap(declaredObjects)];
    return objects.every(isSupported) ? { node, options: value, reference: null } : null;
  }
  if (!REFERENCE_KINDS.some((kind) => value.kind() === kind)) return null;
  const objects = declaredObjects(value);
  return objects.every(isSupported) ? { node, options: null, reference: value } : null;
}

// Put properties before the others, so that a spread after them can override
// them. `insertIntoObject` puts them last in that case.
function insertFirst(editor: ConfigEditor, object: SgNode<Js>, properties: string[]): void {
  const position = object.range().start.index + 1;
  const first = namedChildren(object)[0];
  const isMultiline = editor.source.slice(position, first.range().start.index).includes("\n");
  const separator = isMultiline
    ? `${editor.eol}${lineIndent(editor.source, first.range().start.index)}`
    : " ";
  const insertedText = properties.map((property) => `${separator}${property},`).join("");
  editor.addEdit({ startPos: position, endPos: position, insertedText });
}

// Rewrite a file's uses of the plugin, or return null and leave them alone when
// one can't be carried over. The caller finalizes the editor's removals.
// `loadedName` is what the file calls the new plugin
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
      const call = readCall(parent, name, definition);
      if (!call) return null;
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
  for (const { node, options, reference } of calls) {
    const added: string[] = [];
    if (!options || !hasOption(options, "test")) added.push(`test: ${definition.test}`);
    if (definition.minify && (!options || !hasOption(options, "minify"))) {
      added.push(`minify: ${newName}.${definition.minify}`);
      used.add(definition.minify);
    }
    for (const pair of options && definition.options ? pairsOf(options) : []) {
      const key = pair.field("key");
      const oldName = keyName(pair) ?? "";
      const renamed = definition.options?.names.get(oldName);
      if (!renamed) editor.markForRemoval(pair);
      else if (key && renamed !== oldName) editor.replace(key, renamed);
    }
    if (!added.length) continue;
    const args = node.field("arguments");
    if (reference) {
      // The defaults go first, for the project's options to override them.
      const { start } = reference.range();
      const defaults = `{ ${added.join(", ")}, ...`;
      editor.addEdit({ startPos: start.index, endPos: start.index, insertedText: defaults });
      editor.insertAfter(reference, " }");
    } else if (options && namedChildren(options).some((child) => child.is("spread_element"))) {
      insertFirst(editor, options, added);
    } else if (options) editor.insertIntoObject(options, () => added);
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
