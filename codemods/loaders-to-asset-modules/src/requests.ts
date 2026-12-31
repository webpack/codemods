import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, namedChildren, rangeOf, staticString } from "@webpack/codemod-utils";

import { ASSET_LOADERS } from "./loaders";
import { withoutComments } from "./resolve";

const LOADER = "raw-loader";
// webpack takes the module's type from the name before `!=!`. As it is always
// the same, one `declare module` can cover every request in TypeScript.
const SOURCE_PREFIX = "raw.webpack[asset/source]!=!!!";

// `!!raw-loader!./file.txt` as `raw.webpack[asset/source]!=!!!./file.txt`.
function convertRequest(request: string): string | null {
  if (request.includes("!=!")) return null;
  const start = ["!!", "-!", "!"].find((prefix) => request.startsWith(prefix)) ?? "";
  const [loader, ...rest] = request.slice(start.length).split("!");
  const [name, query = ""] = loader.split("?");
  if (name !== LOADER || !rest.at(-1)) return null;
  // The loader's only option, which no longer matters.
  if (query && !query.includes("esModule")) return null;
  // Other asset loaders would leave their JavaScript in the content.
  if (ASSET_LOADERS.some((item) => rest.slice(0, -1).some((part) => part.includes(item)))) {
    return null;
  }
  return SOURCE_PREFIX + rest.join("!");
}

function identifiersNamed(rootNode: SgNode<Js>, name: string): SgNode<Js>[] {
  return rootNode
    .findAll({ rule: { any: [{ kind: "identifier" }, { kind: "shorthand_property_identifier" }] } })
    .filter((node) => node.text() === name);
}

// `name.default`, when the identifier is the object of one.
function defaultAccessOf(node: SgNode<Js>): SgNode<Js> | null {
  const member = node.parent();
  const isAccess =
    member?.is("member_expression") &&
    member.field("object")?.id() === node.id() &&
    member.field("property")?.text() === "default";
  return isAccess ? member : null;
}

// Whether the statement only takes the default export, which asset modules
// provide as well.
function takesDefault(statement: SgNode<Js>, rootNode: SgNode<Js>): boolean {
  if (statement.find({ rule: { kind: "namespace_export" } })) return false;
  const namespace = statement.find({ rule: { kind: "namespace_import" } });
  if (namespace) {
    const [name] = namedChildren(namespace);
    return identifiersNamed(rootNode, name.text())
      .filter((node) => node.id() !== name.id())
      .every((node) => defaultAccessOf(node) !== null);
  }
  const specifiers = statement.findAll({
    rule: { any: [{ kind: "import_specifier" }, { kind: "export_specifier" }] },
  });
  if (statement.is("export_statement") && !specifiers.length) return false;
  return specifiers.every((specifier) => specifier.field("name")?.text() === "default");
}

// The `.default` accesses to remove from a `require()`, whose result is now the
// text itself. Null when the code also uses the module in another way.
function defaultAccessesOf(call: SgNode<Js>, rootNode: SgNode<Js>): SgNode<Js>[] | null {
  const own = defaultAccessOf(call);
  if (own) return [own];
  const declarator = call.parent();
  if (!declarator?.is("variable_declarator")) return [];
  const name = declarator.field("name");
  // `const { default: text } = require(…)`
  if (!name?.is("identifier")) return null;
  const uses = identifiersNamed(rootNode, name.text()).filter((node) => node.id() !== name.id());
  const accesses = uses.map(defaultAccessOf).filter((access) => access !== null);
  return accesses.length && accesses.length < uses.length ? null : accesses;
}

// Loader requests in the application's own files. Returns whether it replaced
// any.
export function migrateRequests(editor: ConfigEditor): boolean {
  const { rootNode } = editor;
  let isMigrated = false;
  for (const node of rootNode.findAll({ rule: { kind: "string" } })) {
    const request = staticString(node);
    const converted = request && convertRequest(request);
    const parent = node.parent();
    if (!converted || !parent) continue;
    if (parent.is("import_statement") || parent.is("export_statement")) {
      if (!takesDefault(parent, rootNode)) continue;
    } else if (parent.is("arguments")) {
      const call = parent.parent();
      if (!call?.is("call_expression") || withoutComments(namedChildren(parent)).length !== 1) {
        continue;
      }
      const callee = call.field("function");
      if (callee?.text() === "require") {
        const accesses = defaultAccessesOf(call, rootNode);
        if (!accesses) continue;
        for (const access of accesses) {
          const object = access.field("object");
          if (object) editor.removeText({ start: rangeOf(object).end, end: rangeOf(access).end });
        }
      } else if (!callee?.is("import")) {
        continue;
      }
      // `declare module "!!raw-loader!*"`, which the JavaScript types don't have.
    } else if ((parent.kind() as string) !== "module") {
      continue;
    }
    const quote = node.text()[0];
    editor.replace(node, `${quote}${converted}${quote}`);
    isMigrated = true;
  }
  return isMigrated;
}
