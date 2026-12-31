import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import {
  ConfigEditor,
  findPair,
  keyName,
  namedChildren,
  pairsOf,
  unquote,
  updatedWebpackRange,
} from "@webpack/codemod-utils";

import { Plan } from "./plan";
import { LOADER } from "./rules";
import { type Reports, recorded } from "./state";

const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];

export function updateManifest(root: SgRoot<Json>, reports: Reports): string | null {
  // JSON shares the node kinds of JavaScript objects.
  const rootNode = root.root() as unknown as SgNode<Js>;
  const [manifest] = namedChildren(rootNode);
  const plan = new Plan(reports);
  if (!manifest?.is("object") || !plan.changesUnder(root.filename())) return null;

  const isDependencies = (pair: SgNode<Js>): boolean =>
    DEPENDENCY_KEYS.includes(keyName(pair) ?? "");
  // Scripts and tool settings in the manifest can use the loader too.
  const isMentioned = pairsOf(manifest).some(
    (pair) => !isDependencies(pair) && pair.text().includes(LOADER),
  );
  const editor = new ConfigEditor(rootNode);
  for (const section of pairsOf(manifest).filter(isDependencies)) {
    const dependencies = section.field("value");
    if (!dependencies?.is("object")) continue;
    const loader = findPair(dependencies, LOADER);
    if (loader && plan.removesLoader && !isMentioned) editor.markForRemoval(loader);
    const webpack = findPair(dependencies, "webpack")?.field("value");
    const range = webpack && updatedWebpackRange(unquote(webpack.text()));
    if (webpack && range) editor.replace(webpack, JSON.stringify(range));
  }
  editor.finalizeRemovals();
  return editor.hasEdits ? editor.commit() : null;
}

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return updateManifest(root, recorded());
}
