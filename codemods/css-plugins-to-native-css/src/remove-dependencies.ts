import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { ConfigEditor, findPair, keyName, namedChildren, pairsOf } from "@webpack/codemod-utils";

import { MINIMIZER_MODULE } from "./minification";
import { isMinimizerReplaced } from "./minimizer-usage";

// Packages replaced by native CSS; review your lockfile if other tooling
// (Storybook, tests, …) still relies on them.
const REMOVED_PACKAGES = new Set(["mini-css-extract-plugin", "style-loader", "css-loader"]);
const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];

export function removeDependencies(
  root: SgRoot<Json>,
  minimizerReplaced: boolean,
): string | null {
  // JSON shares the object/pair/string node kinds the editor operates on.
  const rootNode = root.root() as unknown as SgNode<Js>;
  const editor = new ConfigEditor(rootNode);
  const manifest = namedChildren(rootNode)[0];
  if (!manifest || manifest.kind() !== "object") return null;
  const removed = new Set(REMOVED_PACKAGES);
  // Scripts and other fields can still name the minimizer plugin.
  const isNamedElsewhere = pairsOf(manifest)
    .filter((pair) => !DEPENDENCY_KEYS.includes(keyName(pair) ?? ""))
    .flatMap((pair) => pair.findAll({ rule: { kind: "string" } }))
    .some((node) => node.text().includes(MINIMIZER_MODULE));
  if (minimizerReplaced && !isNamedElsewhere) removed.add(MINIMIZER_MODULE);
  for (const key of DEPENDENCY_KEYS) {
    const value = findPair(manifest, key)?.field("value");
    if (!value || value.kind() !== "object") continue;
    for (const pair of pairsOf(value)) {
      const name = keyName(pair);
      if (name && removed.has(name)) editor.markForRemoval(pair);
    }
  }
  editor.finalizeRemovals();
  if (!editor.hasEdits) return null;
  return editor.commit();
}

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return removeDependencies(root, isMinimizerReplaced(root.filename()));
}
