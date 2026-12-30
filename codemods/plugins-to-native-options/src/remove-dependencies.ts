import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { ConfigEditor, findPair, keyName, namedChildren, pairsOf } from "@webpack/codemod-utils";

import { replacedPackages } from "./usage-state";

const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  // JSON shares the object/pair/string node kinds the editor operates on.
  const rootNode = root.root() as unknown as SgNode<Js>;
  const manifest = namedChildren(rootNode)[0];
  if (!manifest?.is("object")) return null;

  // Scripts and tool settings in the manifest can use the packages too.
  const otherStrings = pairsOf(manifest)
    .filter((pair) => !DEPENDENCY_KEYS.includes(keyName(pair) ?? ""))
    .flatMap((pair) => pair.findAll({ rule: { kind: "string" } }))
    .map((node) => node.text());
  const removable = replacedPackages(root.filename()).filter(
    (name) => !otherStrings.some((text) => text.includes(name)),
  );

  const editor = new ConfigEditor(rootNode);
  for (const key of DEPENDENCY_KEYS) {
    const section = findPair(manifest, key)?.field("value");
    if (!section?.is("object")) continue;
    for (const pair of pairsOf(section)) {
      if (removable.includes(keyName(pair) ?? "")) editor.markForRemoval(pair);
    }
  }
  editor.finalizeRemovals();
  return editor.hasEdits ? editor.commit() : null;
}
