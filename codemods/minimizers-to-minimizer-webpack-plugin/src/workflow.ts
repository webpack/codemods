import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { parse } from "codemod:ast-grep";
import { ConfigEditor } from "@webpack/codemod-utils";
import { migrateMinimizer } from "@webpack/minimizer-utils";

import { MINIMIZERS, OLD_PACKAGES, TERSER_PACKAGE } from "./packages";
import { migrateTerser } from "./terser";
import { recordFile } from "./usage-state";

// The old packages still named in a file. Any string holding the name counts,
// and so does code that doesn't parse.
function findMentions(rootNode: SgNode<Js>): string[] {
  const kinds = ["string_fragment", "ERROR"].map((kind) => ({ kind }) as Rule<Js>);
  const texts = rootNode.findAll({ rule: { any: kinds } }).map((node) => node.text());
  return OLD_PACKAGES.filter((name) => texts.some((text) => text.includes(name)));
}

export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  const editor = new ConfigEditor(root.root());
  const terser = migrateTerser(editor);
  const migrated: string[] = terser.migrated ? [TERSER_PACKAGE] : [];
  const dependencies: Record<string, Record<string, string>> = {};
  let { name } = terser;
  for (const definition of MINIMIZERS) {
    const migration = migrateMinimizer(editor, definition, name);
    if (!migration) continue;
    ({ name } = migration);
    migrated.push(definition.packageName);
    dependencies[definition.packageName] = migration.dependencies;
  }

  editor.finalizeRemovals();

  const result = migrated.length ? editor.commit() : null;
  const filename = root.filename();
  const language = filename.endsWith(".jsx") || filename.endsWith(".tsx") ? "tsx" : "typescript";
  const rootNode = result === null ? editor.rootNode : parse<Js>(language, result).root();
  recordFile(filename, {
    migrated,
    mentioned: findMentions(rootNode),
    loadsMinimizer: migrated.length > 0,
    dependencies,
  });
  return result;
}
