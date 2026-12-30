import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { ConfigEditor, findPair, keyName, namedChildren, pairsOf } from "@webpack/codemod-utils";

import { usageUnder } from "./usage-state";

const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];

export function updateManifest(
  root: SgRoot<Json>,
  usage: { migrated: string[]; mentioned: string[] },
): string | null {
  // JSON shares the object/pair/string node kinds the editor operates on.
  const rootNode = root.root() as unknown as SgNode<Js>;
  const manifest = namedChildren(rootNode)[0];
  if (!manifest?.is("object")) return null;

  // Scripts and tool settings in the manifest can use the loaders too.
  const otherStrings = pairsOf(manifest)
    .filter((pair) => !DEPENDENCY_KEYS.includes(keyName(pair) ?? ""))
    .flatMap((pair) => pair.findAll({ rule: { kind: "string" } }))
    .map((node) => node.text());
  const isUsed = (name: string): boolean =>
    usage.mentioned.includes(name) || otherStrings.some((text) => text.includes(name));
  // url-loader loads file-loader for the files over its limit.
  const isNeeded = (name: string): boolean =>
    isUsed(name) || (name === "file-loader" && isUsed("url-loader"));

  const migrated = new Set(usage.migrated);
  if (migrated.has("url-loader")) migrated.add("file-loader");

  const editor = new ConfigEditor(rootNode);
  for (const key of DEPENDENCY_KEYS) {
    const section = findPair(manifest, key)?.field("value");
    if (!section?.is("object")) continue;
    for (const pair of pairsOf(section)) {
      const name = keyName(pair) ?? "";
      if (migrated.has(name) && !isNeeded(name)) editor.markForRemoval(pair);
    }
  }
  editor.finalizeRemovals();
  return editor.hasEdits ? editor.commit() : null;
}

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return updateManifest(root, usageUnder(root.filename()));
}
