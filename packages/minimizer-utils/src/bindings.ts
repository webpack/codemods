import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import type { ConfigEditor } from "@webpack/codemod-utils";

export const MINIMIZER_PACKAGE = "minimizer-webpack-plugin";

export const NEW_NAME = "MinimizerPlugin";

const MODULE_LOADER: Rule<Js> = {
  kind: "call_expression",
  has: {
    field: "function",
    any: [
      { kind: "import" },
      { pattern: "require" },
      { pattern: "require.resolve" },
      { pattern: "import.meta.resolve" },
    ],
  },
};

const NAME_KINDS: Rule<Js> = {
  any: [
    "identifier",
    "type_identifier",
    "shorthand_property_identifier",
    "shorthand_property_identifier_pattern",
  ].map((kind) => ({ kind }) as Rule<Js>),
};

// The package name where it loads the module, not in any other string.
export function findRequests(rootNode: SgNode<Js>, packageName: string): SgNode<Js>[] {
  return rootNode.findAll({
    rule: {
      any: [{ pattern: `"${packageName}"` }, { pattern: `'${packageName}'` }],
      inside: {
        any: [
          { kind: "import_statement" },
          { kind: "export_statement" },
          // `import x = require("…")`, which only TypeScript's grammar has.
          { kind: "import_require_clause" } as unknown as Rule<Js>,
          { kind: "arguments", inside: MODULE_LOADER },
        ],
      },
    },
  });
}

export function replaceRequest(editor: ConfigEditor, request: SgNode<Js>): void {
  const quote = request.text()[0];
  editor.replace(request, `${quote}${MINIMIZER_PACKAGE}${quote}`);
}

// Every use of a name, in code or in types.
export function findNames(rootNode: SgNode<Js>, name: string): SgNode<Js>[] {
  return rootNode.findAll({ rule: NAME_KINDS }).filter((node) => node.text() === name);
}
