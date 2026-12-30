import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, namedChildren, rangeOf, staticString } from "@webpack/codemod-utils";

import { ASSET_LOADERS, type AssetLoader } from "./loaders";
import { withoutComments } from "./resolve";

// `!!raw-loader!./file.txt` as `./file.txt.webpack[asset/source]!=!!!./file.txt`.
// Like the original, `!!` skips the loaders and type of the configuration's
// rules. It doesn't skip their `generator`, which would change the result of
// the other asset loaders.
function convertRequest(request: string): string | null {
  if (!request.startsWith("!!")) return null;
  const [loader, ...rest] = request.slice(2).split("!");
  const file = rest.at(-1);
  if (loader !== "raw-loader" || !file || file.includes("?") || file.includes("[")) return null;
  // Other asset loaders would leave their JavaScript in the content.
  if (ASSET_LOADERS.some((item) => rest.slice(0, -1).some((part) => part.includes(item)))) {
    return null;
  }
  return `${file}.webpack[asset/source]!=!!!${rest.join("!")}`;
}

// Whether the statement only takes the default export, which asset modules
// provide as well.
function takesDefault(statement: SgNode<Js>): boolean {
  if (statement.find({ rule: { any: [{ kind: "namespace_import" }, { kind: "namespace_export" }] } })) {
    return false;
  }
  const specifiers = statement.findAll({
    rule: { any: [{ kind: "import_specifier" }, { kind: "export_specifier" }] },
  });
  if (statement.is("export_statement") && !specifiers.length) return false;
  return specifiers.every((specifier) => specifier.field("name")?.text() === "default");
}

// Loader requests in the application's own files.
export function migrateRequests(editor: ConfigEditor): AssetLoader[] {
  const migrated = new Set<AssetLoader>();
  for (const node of editor.rootNode.findAll({ rule: { kind: "string" } })) {
    const request = staticString(node);
    const converted = request && convertRequest(request);
    if (!converted) continue;
    const parent = node.parent();
    if (parent?.is("import_statement") || parent?.is("export_statement")) {
      if (!takesDefault(parent)) continue;
    } else {
      const call = parent?.is("arguments") ? parent.parent() : null;
      if (!parent || !call?.is("call_expression")) continue;
      if (withoutComments(namedChildren(parent)).length !== 1) continue;
      const callee = call.field("function");
      if (callee?.text() === "require") {
        // The loader's module had a `default` export; an asset module is the
        // value itself.
        const member = call.parent();
        if (!member?.is("member_expression") || member.field("property")?.text() !== "default") {
          continue;
        }
        editor.removeText({ start: rangeOf(call).end, end: rangeOf(member).end });
      } else if (!callee?.is("import")) {
        continue;
      }
    }
    const quote = node.text()[0];
    editor.replace(node, `${quote}${converted}${quote}`);
    migrated.add("raw-loader");
  }
  return [...migrated];
}
