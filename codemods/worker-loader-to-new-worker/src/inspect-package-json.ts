import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import { findPair, namedChildren, unquote } from "@webpack/codemod-utils";

import { record } from "./state";

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  // JSON shares the node kinds of JavaScript objects.
  const [manifest] = namedChildren(root.root() as unknown as SgNode<Js>);
  if (!manifest?.is("object")) return null;
  const type = findPair(manifest, "type")?.field("value");
  record(root.filename(), { isCommonJs: !!type && unquote(type.text()) === "commonjs" });
  return null;
}
