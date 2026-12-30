import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { ConfigEditor, findPair, keyName, namedChildren, pairsOf } from "@webpack/codemod-utils";
import { type MinimizerUsage, replaceMinimizerPackages } from "@webpack/minimizer-utils";

import { usageUnder } from "./usage-state";

// Packages replaced by native CSS; review your lockfile if other tooling
// (Storybook, tests, …) still relies on them.
const REMOVED_PACKAGES = new Set(["mini-css-extract-plugin", "style-loader", "css-loader"]);
const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];

export function updateManifest(root: SgRoot<Json>, usage: MinimizerUsage): string | null {
  // JSON shares the object/pair/string node kinds the editor operates on.
  const rootNode = root.root() as unknown as SgNode<Js>;
  const editor = new ConfigEditor(rootNode);
  const manifest = namedChildren(rootNode)[0];
  if (!manifest || manifest.kind() !== "object") return null;
  for (const key of DEPENDENCY_KEYS) {
    const value = findPair(manifest, key)?.field("value");
    if (!value || value.kind() !== "object") continue;
    for (const pair of pairsOf(value)) {
      const name = keyName(pair);
      if (name && REMOVED_PACKAGES.has(name)) editor.markForRemoval(pair);
    }
  }
  replaceMinimizerPackages(editor, manifest, usage);
  editor.finalizeRemovals();
  if (!editor.hasEdits) return null;
  return editor.commit();
}

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return updateManifest(root, usageUnder(root.filename()));
}
