import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { parse } from "codemod:ast-grep";
import { ConfigEditor, type ModuleBinding } from "@webpack/codemod-utils";

import { nodeExternalsMigration } from "./node-externals";
import { tsconfigPathsMigration } from "./tsconfig-paths";
import { recordUsage } from "./usage-state";

// An import that also brings other names in must stay for them.
function isOnlyBinding({ statement }: ModuleBinding): boolean {
  if (!statement.is("import_statement")) return true;
  const imported = statement.findAll({
    rule: {
      any: [
        { kind: "import_specifier" },
        { kind: "namespace_import" },
        { kind: "identifier", inside: { kind: "import_clause" } },
      ],
    },
  });
  return imported.length === 1;
}

function languageOf(root: SgRoot<Js>): string {
  return /\.[jt]sx$/.test(root.filename()) ? "tsx" : "typescript";
}

// Any string holding the name counts, whatever loads it, and so does code that
// doesn't parse: package.json only loses what is certainly unused.
function mentionsPackage(rootNode: SgNode<Js>, name: string): boolean {
  const kinds = ["string_fragment", "ERROR"].map((kind) => ({ kind }) as Rule<Js>);
  return !!rootNode.find({ rule: { any: kinds, regex: name } });
}

export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const editor = new ConfigEditor(root.root());
  // Each migration stands alone: one that finds nothing it can safely replace
  // doesn't hold back the others.
  const migrations = [nodeExternalsMigration(editor), tsconfigPathsMigration(editor)];
  const applied = migrations.filter((migration) => migration.run());

  editor.finalizeRemovals();
  for (const { bindings } of applied) {
    for (const binding of bindings) {
      if (isOnlyBinding(binding)) editor.removeBindingIfUnused(binding);
    }
  }

  // Removing the first imports of the file leaves their blank line behind.
  const result = editor.hasEdits ? editor.commit().replace(/^(?:\r?\n)+/, "") : null;
  const migrated = result === null ? editor.rootNode : parse<Js>(languageOf(root), result).root();
  recordUsage(root.filename(), {
    migrated: applied.map(({ packageName }) => packageName),
    mentioned: migrations
      .map(({ packageName }) => packageName)
      .filter((name) => mentionsPackage(migrated, name)),
  });
  return result;
}
