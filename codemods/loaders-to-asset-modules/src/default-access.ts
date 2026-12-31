import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  namedChildren,
  rangeOf,
  staticString,
} from "@webpack/codemod-utils";

import { type FileRule, type RequestedFile, isMigratedAsset } from "./file-rules";

export function identifiersNamed(rootNode: SgNode<Js>, name: string): SgNode<Js>[] {
  return rootNode
    .findAll({ rule: { any: [{ kind: "identifier" }, { kind: "shorthand_property_identifier" }] } })
    .filter((node) => node.text() === name);
}

// `name.default`, when the node is the object of one.
export function defaultAccessOf(node: SgNode<Js>): SgNode<Js> | null {
  const member = node.parent();
  const isAccess =
    member?.is("member_expression") &&
    member.field("object")?.id() === node.id() &&
    member.field("property")?.text() === "default";
  return isAccess ? member : null;
}

// The `.default` accesses to remove from a `require()`, whose result is now the
// value itself. Null when the code also uses the module in another way.
export function defaultAccessesOf(
  call: SgNode<Js>,
  rootNode: SgNode<Js>,
): SgNode<Js>[] | null {
  const own = defaultAccessOf(call);
  if (own) return [own];
  const declarator = call.parent();
  if (!declarator?.is("variable_declarator")) return [];
  const name = declarator.field("name");
  // `const { default: image } = require(…)`
  if (!name?.is("identifier")) return null;
  const uses = identifiersNamed(rootNode, name.text()).filter((node) => node.id() !== name.id());
  const accesses = uses.map(defaultAccessOf).filter((access) => access !== null);
  return accesses.length && accesses.length < uses.length ? null : accesses;
}

export function removeDefault(editor: ConfigEditor, access: SgNode<Js>): void {
  const object = access.field("object");
  if (object) editor.removeText({ start: rangeOf(object).end, end: rangeOf(access).end });
}

function joinPath(folder: string, request: string): string {
  const segments: string[] = [];
  for (const part of `${folder}/${request}`.replaceAll("\\", "/").split("/")) {
    if (part === ".." && segments.length) segments.pop();
    else if (part && part !== ".") segments.push(part);
  }
  return `/${segments.join("/")}`;
}

// The file a `require()` asks for, or null when its extension isn't known.
function requestedFile(argument: SgNode<Js>, filename: string): RequestedFile | null {
  const request = staticString(argument)?.split("?")[0];
  if (request?.includes("!")) return null;
  const end = request ?? knownEndOf(argument);
  const name = end?.split("/").at(-1);
  if (!end || !name?.includes(".") || name.endsWith(".")) return null;
  if (!request?.startsWith(".")) return { path: `/${end}`, isPartial: true };
  const path = filename.replaceAll("\\", "/");
  return { path: joinPath(path.slice(0, path.lastIndexOf("/") + 1), request), isPartial: false };
}

// The last string of `"./img/" + name + ".png"` or of a template.
function knownEndOf(node: SgNode<Js>): string | null {
  if (node.is("binary_expression")) return staticString(node.field("right"));
  if (!node.is("template_string")) return null;
  const last = namedChildren(node).at(-1);
  return last?.is("string_fragment") ? last.text() : null;
}

// Removes `.default` from each `require()` of a file that is now an asset
// module, which exports the value itself.
export function removeDefaults(editor: ConfigEditor, filename: string, rules: FileRule[]): boolean {
  let isChanged = false;
  for (const call of editor.rootNode.findAll({ rule: { pattern: "require($FILE)" } })) {
    const argument = call.getMatch("FILE");
    const file = argument && requestedFile(argument, filename);
    if (!file || !isMigratedAsset(file, rules)) continue;
    for (const access of defaultAccessesOf(call, editor.rootNode) ?? []) {
      removeDefault(editor, access);
      isChanged = true;
    }
  }
  return isChanged;
}
