import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  collectModuleBindings,
  findPair,
  keyName,
  lineIndent,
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
function hasSharedOptions(object: SgNode<Js>, acceptsSpread: boolean): boolean {
  return namedChildren(object).every((child) => {
    if (child.is("comment")) return true;
    if (child.is("spread_element")) return acceptsSpread;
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

function readCall(node: SgNode<Js>, acceptsUnknown: boolean): PluginCall | null {
  const args = node.field("arguments");
  const values = args ? namedChildren(args).filter((child) => !child.is("comment")) : [];
  if (!values.length) return { node, options: null, reference: null };
  const [value] = values;
  if (values.length > 1) return null;
  if (value.is("object")) {
    const spreads = namedChildren(value)
      .filter((child) => child.is("spread_element"))
      .flatMap((spread) => namedChildren(spread));
    const isSupported =
      hasSharedOptions(value, acceptsUnknown) &&
      spreads.flatMap(declaredObjects).every((object) => hasSharedOptions(object, true));
    return isSupported ? { node, options: value, reference: null } : null;
  }
  if (!acceptsUnknown || !REFERENCE_KINDS.some((kind) => value.kind() === kind)) return null;
  const isSupported = declaredObjects(value).every((object) => hasSharedOptions(object, true));
  return isSupported ? { node, options: null, reference: value } : null;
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
      // Options out of sight could hold a function the new package calls differently.
      const call = readCall(parent, definition.keepsCustomFunctions);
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
  for (const { node, options, reference } of calls) {
    const added: string[] = [];
    if (!options || !hasOption(options, "test")) added.push(`test: ${definition.test}`);
    if (!options || !hasOption(options, "minify")) {
      added.push(`minify: ${newName}.${definition.minify}`);
      used.add(definition.minify);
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
