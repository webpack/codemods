import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { ConfigEditor, namedChildren } from "@webpack/codemod-utils";
import { type MinimizerUsage, replaceMinimizerPackages } from "@webpack/minimizer-utils";

import { usageUnder } from "./usage-state";

export function updateManifest(root: SgRoot<Json>, usage: MinimizerUsage): string | null {
  // JSON shares the object/pair/string node kinds the editor operates on.
  const rootNode = root.root() as unknown as SgNode<Js>;
  const manifest = namedChildren(rootNode)[0];
  if (!manifest?.is("object")) return null;
  const editor = new ConfigEditor(rootNode);
  replaceMinimizerPackages(editor, manifest, usage);
  editor.finalizeRemovals();
  return editor.hasEdits ? editor.commit() : null;
}

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return updateManifest(root, usageUnder(root.filename()));
}
