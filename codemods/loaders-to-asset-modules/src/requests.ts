import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, namedChildren, staticString } from "@webpack/codemod-utils";

import { defaultAccessOf, defaultAccessesOf, identifiersNamed, removeDefault } from "./default-access";
import { ASSET_LOADERS, type AssetLoader } from "./loaders";
import { withoutComments } from "./resolve";

const TYPES: Record<AssetLoader, string> = {
  "file-loader": "asset/resource",
  "raw-loader": "asset/source",
  "url-loader": "asset/inline",
};

// `!!url-loader!./a.png` as `./a.png.webpack[asset/inline]!=!!!./a.png`. webpack
// takes the type from the name before `!=!`, and the extension as well, which
// decides the MIME type and the name of the file.
//
// Text needs no extension, so raw-loader always gets the same name: one
// `declare module` can then cover every request in TypeScript.
function convertRequest(
  request: string,
  isTypeScript: boolean,
): { loader: AssetLoader; text: string } | null {
  if (request.includes("!=!")) return null;
  const start = ["!!", "-!", "!"].find((prefix) => request.startsWith(prefix)) ?? "";
  const [first, ...rest] = request.slice(start.length).split("!");
  const [name, query = ""] = first.split("?");
  const loader = ASSET_LOADERS.find((item) => item === name);
  const file = rest.at(-1)?.split("?")[0];
  if (!loader || !file) return null;
  if (isTypeScript && loader !== "raw-loader") return null;
  // A request can't carry any other option of an asset module.
  if (query && query !== "esModule=false" && query !== "esModule=true") return null;
  // Other asset loaders would leave their JavaScript in the content.
  if (ASSET_LOADERS.some((item) => rest.slice(0, -1).some((part) => part.includes(item)))) {
    return null;
  }
  const label = loader === "raw-loader" ? "raw" : file;
  return { loader, text: `${label}.webpack[${TYPES[loader]}]!=!!!${rest.join("!")}` };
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

// Loader requests in the application's own files. Returns the loaders replaced.
export function migrateRequests(editor: ConfigEditor, isTypeScript: boolean): AssetLoader[] {
  const { rootNode } = editor;
  const migrated = new Set<AssetLoader>();
  for (const node of rootNode.findAll({ rule: { kind: "string" } })) {
    const request = staticString(node);
    const converted = request && convertRequest(request, isTypeScript);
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
        for (const access of accesses) removeDefault(editor, access);
      } else if (!callee?.is("import")) {
        continue;
      }
      // `declare module "!!raw-loader!*"`, which the JavaScript types don't have.
    } else if ((parent.kind() as string) !== "module") {
      continue;
    }
    const quote = node.text()[0];
    editor.replace(node, `${quote}${converted.text}${quote}`);
    migrated.add(converted.loader);
  }
  return [...migrated];
}
