import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  type ModuleBinding,
  keyName,
  lineIndent,
  lineStart,
  namedChildren,
  unwrapFilterCall,
} from "@webpack/codemod-utils";

export interface Migration {
  packageName: string;
  bindings: ModuleBinding[];
  // Returns whether at least one configuration was migrated.
  run(): boolean;
}

export function membersOf(node: SgNode<Js>): SgNode<Js>[] {
  return namedChildren(node).filter((child) => !child.is("comment"));
}

// Files parse as TypeScript, whose extra kinds the JavaScript types don't list.
const WRAPPER: Rule<Js> = {
  any: [
    "parenthesized_expression",
    "as_expression",
    "satisfies_expression",
    "non_null_expression",
  ].map((kind) => ({ kind }) as Rule<Js>),
};

// `(x)`, `x as T`, `x satisfies T` and `x!` all evaluate to `x`.
export function unwrapExpression(node: SgNode<Js>): SgNode<Js> {
  let current = node;
  while (current.matches({ rule: WRAPPER })) {
    const inner = membersOf(current)[0];
    if (!inner) break;
    current = inner;
  }
  return current;
}

// The key of a property with the given name, quoted or not.
function keyRule(name: string): Rule<Js> {
  return {
    any: [
      { pattern: { context: `({ ${name}: 0 })`, selector: "property_identifier" } },
      { pattern: { context: `({ "${name}": 0 })`, selector: "string" } },
      { pattern: { context: `({ '${name}': 0 })`, selector: "string" } },
    ],
  };
}

export function pairRule(name: string): Rule<Js> {
  return { kind: "pair", has: { field: "key", ...keyRule(name) } };
}

// ast-grep reads `$NAME` as a metavariable, which would match any identifier.
function isPlainPattern(name: string): boolean {
  return !name.startsWith("$") || (name[1] >= "a" && name[1] <= "z");
}

// What a plugin is called through: one of its bindings or an inline `require`,
// or one of the given exports read from them.
export function pluginReferenceRule(
  packageName: string,
  bindings: ModuleBinding[],
  exportNames: string[],
): Rule<Js> {
  const module: Rule<Js> = {
    any: [
      { pattern: `require("${packageName}")` },
      { pattern: `require('${packageName}')` },
      ...bindings
        .filter(({ name }) => isPlainPattern(name))
        .map(({ name }) => ({ pattern: name })),
    ],
  };
  return {
    any: [
      module,
      {
        kind: "member_expression",
        all: [
          { has: { field: "object", ...module } },
          {
            has: {
              field: "property",
              any: exportNames.map((name) => ({
                pattern: { context: `module.${name}`, selector: "property_identifier" as const },
              })),
            },
          },
        ],
      },
    ],
  };
}

// `new Plugin(...)`, for a reference that may sit in parentheses.
export function newPluginRule(reference: Rule<Js>): Rule<Js> {
  return {
    kind: "new_expression",
    has: {
      field: "constructor",
      any: [reference, { kind: "parenthesized_expression", has: reference }],
    },
  };
}

// The options passed to a plugin, by name. Null when they can't all be read.
export function readOptions(args: SgNode<Js> | null): Map<string, SgNode<Js>> | null {
  const values = args ? membersOf(args) : [];
  if (!values.length) return new Map();
  return values.length > 1 ? null : readObject(unwrapExpression(values[0]));
}

// The values of an object by name. Null when it isn't a literal, or holds
// spreads, shorthands, methods or computed keys.
export function readObject(literal: SgNode<Js>): Map<string, SgNode<Js>> | null {
  if (!literal.is("object")) return null;
  const options = new Map<string, SgNode<Js>>();
  for (const member of membersOf(literal)) {
    const value = member.is("pair") ? member.field("value") : null;
    const name = keyName(member);
    if (!value || !name || member.field("key")?.is("computed_property_name")) return null;
    options.set(name, unwrapExpression(value));
  }
  return options;
}

export interface PluginList {
  // The elements the plugin calls sit in, as they appear in the list.
  matches: { element: SgNode<Js>; call: SgNode<Js> }[];
  // Whether the list holds anything else.
  hasOthers: boolean;
}

// Split a `plugins`/`externals` value into the plugin's calls and the rest.
export function readPluginList(
  value: SgNode<Js>,
  pluginCall: Rule<Js>,
): PluginList {
  const list = unwrapFilterCall(unwrapExpression(value));
  const elements = list.is("array") ? membersOf(list) : [list];
  const matches = elements
    .map((element) => ({ element, call: unwrapExpression(element) }))
    .filter(({ call }) => call.matches({ rule: pluginCall }));
  return { matches, hasOthers: matches.length < elements.length };
}

export function hasSpread(object: SgNode<Js>): boolean {
  return object.matches({ rule: { has: { kind: "spread_element" } } });
}

// Whether the object defines the property, in any form (pair, shorthand, method).
export function definesProperty(object: SgNode<Js>, name: string): boolean {
  return object.matches({
    rule: {
      has: {
        any: [
          pairRule(name),
          { pattern: { context: `({ ${name} })`, selector: "shorthand_property_identifier" } },
          { kind: "method_definition", has: { field: "name", ...keyRule(name) } },
        ],
      },
    },
  });
}

// Source text of a node moved to a line with another indentation.
export function reindent(editor: ConfigEditor, node: SgNode<Js>, indent: string): string {
  return reindentText(node.text(), lineIndent(editor.source, node.range().start.index), indent);
}

export function reindentText(text: string, from: string, to: string): string {
  return text
    .split("\n")
    .map((line, index) => (index > 0 && line.startsWith(from) ? to + line.slice(from.length) : line))
    .join("\n");
}

export function withComment(property: string, comment: string | null, indent: string | null): string {
  if (!comment) return property;
  return indent === null ? `/* ${comment} */ ${property}` : `// ${comment}\n${indent}${property}`;
}

// Indentation of the object's properties, or null when it is on a single line.
export function propertyIndent(editor: ConfigEditor, pair: SgNode<Js>): string | null {
  const start = pair.range().start.index;
  const indent = lineIndent(editor.source, start);
  return lineStart(editor.source, start) + indent.length === start ? indent : null;
}

// Take the plugin calls out of the pair's list and put the native property in
// its place, or right after it when the list keeps other elements.
export function replacePluginCalls(
  editor: ConfigEditor,
  pair: SgNode<Js>,
  list: PluginList,
  property: string,
): void {
  if (!list.hasOthers) {
    editor.replace(pair, property);
    return;
  }
  for (const { element } of list.matches) editor.markForRemoval(element);
  const indent = propertyIndent(editor, pair);
  editor.insertAfter(pair, indent === null ? `, ${property}` : `,\n${indent}${property}`);
}
