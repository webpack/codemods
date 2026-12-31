import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { parse } from "codemod:ast-grep";
import { ConfigEditor, type ModuleBinding } from "@webpack/codemod-utils";

import { manifestMigration } from "./manifest";
import { nodeExternalsMigration } from "./node-externals";
import { outputMigrations } from "./output";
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

function isTypeScript(root: SgRoot<Js>): boolean {
  return [".ts", ".mts", ".cts", ".tsx"].some((extension) => root.filename().endsWith(extension));
}

function languageOf(root: SgRoot<Js>): string {
  const filename = root.filename();
  return filename.endsWith(".jsx") || filename.endsWith(".tsx") ? "tsx" : "typescript";
}

// Removing the first imports of a file leaves the blank line after them behind.
function withoutLeadingBlankLines(source: string): string {
  let start = 0;
  while (source[start] === "\n" || source[start] === "\r") start += 1;
  return source.slice(start);
}

// Any string holding the name counts, whatever loads it, and so does code that
// doesn't parse: package.json only loses what is certainly unused.
function mentionsPackage(rootNode: SgNode<Js>, name: string): boolean {
  const kinds = ["string_fragment", "ERROR"].map((kind) => ({ kind }) as Rule<Js>);
  return rootNode.findAll({ rule: { any: kinds } }).some((node) => node.text().includes(name));
}

export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const editor = new ConfigEditor(root.root());
  // Each migration stands alone: one that finds nothing it can safely replace
  // doesn't hold back the others.
  const migrations = [
    nodeExternalsMigration(editor),
    tsconfigPathsMigration(editor),
    ...outputMigrations(editor),
    manifestMigration(editor, isTypeScript(root)),
  ];
  const applied = migrations.filter((migration) => migration.run());

  editor.finalizeRemovals();
  for (const { bindings } of applied) {
    for (const binding of bindings) {
      if (isOnlyBinding(binding)) editor.removeBindingIfUnused(binding);
    }
  }

  const result = editor.hasEdits ? withoutLeadingBlankLines(editor.commit()) : null;
  const migrated = result === null ? editor.rootNode : parse<Js>(languageOf(root), result).root();
  recordUsage(root.filename(), {
    migrated: applied.map(({ packageName }) => packageName),
    mentioned: migrations
      .map(({ packageName }) => packageName)
      .filter((name) => mentionsPackage(migrated, name)),
  });
  return result;
}
