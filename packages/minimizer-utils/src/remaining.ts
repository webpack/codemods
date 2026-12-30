import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import { ConfigEditor } from "@webpack/codemod-utils";
import { parse } from "codemod:ast-grep";

import type { MinimizerDefinition } from "./definitions";
import type { MinimizerUsage } from "./manifest";
import { migrateMinimizer } from "./migrate";

// Any string naming the package counts, and so does code that doesn't parse.
function mentions(rootNode: SgNode<Js>, packageName: string): boolean {
  const kinds = ["string_fragment", "ERROR"].map((kind) => ({ kind }) as Rule<Js>);
  return rootNode
    .findAll({ rule: { any: kinds } })
    .some((node) => node.text().includes(packageName));
}

// Move the uses webpack's own minifier didn't take over to
// `minimizer-webpack-plugin`, which has the same engines and options. `native`
// is the source after the native migration, or null when it changed nothing.
export function migrateRemainingMinimizers(
  definition: MinimizerDefinition,
  filename: string,
  original: SgNode<Js>,
  native: string | null,
): { result: string | null; usage: MinimizerUsage | null } {
  const { packageName } = definition;
  if (!mentions(original, packageName)) return { result: native, usage: null };
  const language = filename.endsWith(".jsx") || filename.endsWith(".tsx") ? "tsx" : "typescript";
  const read = (source: string): SgNode<Js> => parse<Js>(language, source).root();

  const editor = new ConfigEditor(native === null ? original : read(native));
  const migration = migrateMinimizer(editor, definition);
  editor.finalizeRemovals();
  const result = migration ? editor.commit() : native;
  const isStillNamed = result === null || mentions(read(result), packageName);
  return {
    result,
    usage: {
      migrated: migration || !isStillNamed ? [packageName] : [],
      mentioned: isStillNamed ? [packageName] : [],
      loadsMinimizer: !!migration,
      dependencies: migration ? { [packageName]: migration.dependencies } : {},
    },
  };
}
