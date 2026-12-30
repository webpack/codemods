import type Js from "@codemod.com/jssg-types/langs/javascript";
import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgNode, SgRoot } from "@codemod.com/jssg-types/main";
import {
  ConfigEditor,
  findPair,
  keyName,
  lineIndent,
  namedChildren,
  pairsOf,
  unquote,
} from "@webpack/codemod-utils";
import { MINIMIZER_PACKAGE } from "@webpack/minimizer-utils";

import { MINIMIZER_VERSION, OLD_PACKAGES } from "./packages";
import { type FileUsage, usageUnder } from "./usage-state";

const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];

// The new version in the same form as the old one: `^`, unless it was a `~`
// range or an exact version.
function minimizerRange(range: string): string {
  if (range.startsWith("~")) return `~${MINIMIZER_VERSION}`;
  const parts = range.split(".").map(Number);
  const isExact = parts.length === 3 && !parts.some(Number.isNaN);
  return isExact ? MINIMIZER_VERSION : `^${MINIMIZER_VERSION}`;
}

export function updateManifest(root: SgRoot<Json>, usage: FileUsage): string | null {
  // JSON shares the object/pair/string node kinds the editor operates on.
  const rootNode = root.root() as unknown as SgNode<Js>;
  const manifest = namedChildren(rootNode)[0];
  if (!manifest?.is("object") || !usage.migrated.length) return null;

  const sections = DEPENDENCY_KEYS.map((key) => findPair(manifest, key)?.field("value")).filter(
    (section): section is SgNode<Js, "object"> => !!section?.is("object"),
  );
  const isDeclared = (name: string): boolean =>
    sections.some((section) => findPair(section, name));
  // Scripts, `overrides` and tool settings can still name the old packages.
  const otherStrings = pairsOf(manifest)
    .filter((pair) => !DEPENDENCY_KEYS.includes(keyName(pair) ?? ""))
    .flatMap((pair) => pair.findAll({ rule: { kind: "string" } }))
    .map((node) => node.text());
  const isStillUsed = (name: string): boolean =>
    usage.mentioned.includes(name) || otherStrings.some((text) => text.includes(name));

  const editor = new ConfigEditor(rootNode);
  let hasMinimizer = isDeclared(MINIMIZER_PACKAGE);
  const addedNames = new Set<string>();
  for (const section of sections) {
    for (const name of OLD_PACKAGES.filter((old) => usage.migrated.includes(old))) {
      const old = findPair(section, name);
      if (!old) continue;
      const added: string[] = [];
      if (!hasMinimizer) {
        const range = minimizerRange(unquote(old.field("value")?.text() ?? ""));
        added.push(`"${MINIMIZER_PACKAGE}": "${range}"`);
        hasMinimizer = true;
      }
      for (const [dependency, range] of Object.entries(usage.dependencies[name] ?? {})) {
        if (isDeclared(dependency) || addedNames.has(dependency)) continue;
        added.push(`"${dependency}": "${range}"`);
        addedNames.add(dependency);
      }
      if (isStillUsed(name)) {
        if (added.length) editor.insertIntoObject(section, () => added);
      } else if (added.length) {
        const indent = lineIndent(editor.source, old.range().start.index);
        const separator = section.text().includes("\n") ? `,\n${indent}` : ", ";
        editor.replace(old, added.join(separator));
      } else {
        editor.markForRemoval(old);
      }
    }
  }
  editor.finalizeRemovals();
  return editor.hasEdits ? editor.commit() : null;
}

export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  return updateManifest(root, usageUnder(root.filename()));
}
