import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  findPair,
  keyName,
  lineIndent,
  pairsOf,
  unquote,
} from "@webpack/codemod-utils";

import { MINIMIZER_PACKAGE } from "./bindings";

// The latest version when this was written. `^` still installs the newest 5.x.
const MINIMIZER_VERSION = "5.16.3";
const DEPENDENCY_KEYS = ["dependencies", "devDependencies"];

// What a migration did to the minimizer packages of one file, or of several.
export interface MinimizerUsage {
  // Old packages it stopped loading.
  migrated: string[];
  // Old packages it still names.
  mentioned: string[];
  // Whether it loads `minimizer-webpack-plugin` in their place.
  loadsMinimizer: boolean;
  // What each old package installed and the project now has to, with ranges.
  dependencies: Record<string, Record<string, string>>;
}

export function mergeUsages(usages: MinimizerUsage[]): MinimizerUsage {
  const dependencies: MinimizerUsage["dependencies"] = {};
  for (const [name, added] of usages.flatMap((usage) => Object.entries(usage.dependencies))) {
    dependencies[name] = { ...dependencies[name], ...added };
  }
  return {
    migrated: usages.flatMap((usage) => usage.migrated),
    mentioned: usages.flatMap((usage) => usage.mentioned),
    loadsMinimizer: usages.some((usage) => usage.loadsMinimizer),
    dependencies,
  };
}

// The new version in the same form as the old one: `^`, unless it was a `~`
// range or an exact version.
function minimizerRange(range: string): string {
  if (range.startsWith("~")) return `~${MINIMIZER_VERSION}`;
  const parts = range.split(".").map(Number);
  const isExact = parts.length === 3 && !parts.some(Number.isNaN);
  return isExact ? MINIMIZER_VERSION : `^${MINIMIZER_VERSION}`;
}

// Replace the migrated packages in a `package.json`, or drop them when nothing
// takes their place. The caller finalizes the editor's removals.
export function replaceMinimizerPackages(
  editor: ConfigEditor,
  manifest: SgNode<Js>,
  usage: MinimizerUsage,
): void {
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

  let needsMinimizer = usage.loadsMinimizer && !isDeclared(MINIMIZER_PACKAGE);
  const addedNames = new Set<string>();
  for (const section of sections) {
    for (const name of new Set(usage.migrated)) {
      const old = findPair(section, name);
      if (!old) continue;
      const added: string[] = [];
      if (needsMinimizer) {
        const range = minimizerRange(unquote(old.field("value")?.text() ?? ""));
        added.push(`"${MINIMIZER_PACKAGE}": "${range}"`);
        needsMinimizer = false;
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
}
