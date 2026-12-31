import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { ConfigEditor } from "@webpack/codemod-utils";

import { removeDefaults } from "./default-access";
import type { FileRule } from "./file-rules";
import { recordedRules } from "./usage-state";

export function updateSource(root: SgRoot<Js>, rules: FileRule[]): string | null {
  if (!rules.some((rule) => rule.isMigrated)) return null;
  const editor = new ConfigEditor(root.root());
  return removeDefaults(editor, root.filename(), rules) ? editor.commit() : null;
}

// Runs once every configuration has been read: a file can come before the one
// with its rule.
export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  return updateSource(root, recordedRules());
}
