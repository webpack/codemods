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
} from "@webpack/codemod-utils";

import { usageUnder } from "./usage-state";

const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];
// The latest version when this was written. The caret ranges most projects use
// still install the newest 5.x.
const WEBPACK_VERSION = "5.114.5";

function isOlder(version: number[], other: number[]): boolean {
  const index = version.findIndex((part, position) => part !== other[position]);
  return index >= 0 && version[index] < other[index];
}

// The same kind of range (`^`, `~` or exact) on the current version. Null when
// it is already there, isn't webpack 5, or is anything else: a tag, a wider
// range, `workspace:`, `catalog:`, …
function updatedRange(range: string): string | null {
  const prefix = range.startsWith("^") || range.startsWith("~") ? range[0] : "";
  const parts = range.slice(prefix.length).split(".");
  if (parts.some((part) => part === "") || parts.length > 3) return null;
  const version = parts.map(Number);
  // `^5` and `^5.90` leave the missing parts at zero.
  while (version.length < 3) version.push(0);
  if (version.some(Number.isNaN) || version[0] !== 5) return null;
  if (!isOlder(version, WEBPACK_VERSION.split(".").map(Number))) return null;
  // A bare `5` is a range as well, not an exact version.
  return `${prefix || (parts.length < 3 ? "^" : "")}${WEBPACK_VERSION}`;
}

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
      // Some asset module options only exist in recent versions.
      const value = name === "webpack" && migrated.size ? pair.field("value") : null;
      const range = value && updatedRange(unquote(value.text()));
      if (value && range) editor.replace(value, JSON.stringify(range));
    }
  }
  editor.finalizeRemovals();
  return editor.hasEdits ? editor.commit() : null;
}

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return updateManifest(root, usageUnder(root.filename()));
}
