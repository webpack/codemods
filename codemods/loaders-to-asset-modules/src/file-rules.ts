import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { findPair, namedChildren, staticString } from "@webpack/codemod-utils";

import type { LoaderUse } from "./loaders";
import { withoutComments } from "./resolve";

// Files a rule without a `test` is taken to be for.
const ASSET_EXTENSIONS = [
  "apng", "avif", "bmp", "cur", "gif", "ico", "jpeg", "jpg", "png", "svg", "webp",
  "eot", "otf", "ttf", "woff", "woff2",
  "aac", "flac", "mp3", "mp4", "ogg", "wav", "webm",
  "md", "pdf", "txt",
];

interface Pattern {
  source: string;
  flags: string;
}

// What the workflow keeps about a rule to know how its files are loaded.
export interface FileRule {
  // Null without a `test`, or with one that isn't a regular expression.
  test: Pattern[] | null;
  exclude: Pattern[];
  // Whether the codemod made it an asset module, from a loader that exported an
  // ES module.
  isMigrated: boolean;
  // Whether its `test` couldn't be read.
  isUnreadable: boolean;
}

// A file as a request names it.
export interface RequestedFile {
  path: string;
  // Whether the folders are missing or the name has a variable part.
  isPartial: boolean;
}

function patternsOf(condition: SgNode<Js> | null | undefined): (Pattern | null)[] {
  if (!condition) return [];
  if (condition.is("array")) return withoutComments(namedChildren(condition)).flatMap(patternsOf);
  if (!condition.is("regex")) return [null];
  return [
    {
      source: condition.field("pattern")?.text() ?? "",
      flags: condition.field("flags")?.text() ?? "",
    },
  ];
}

export function fileRule(
  test: SgNode<Js> | null | undefined,
  exclude: SgNode<Js> | null | undefined,
  use: LoaderUse | undefined,
): FileRule {
  const tests = patternsOf(test);
  const known = tests.filter((pattern) => pattern !== null);
  return {
    test: test && known.length === tests.length ? known : null,
    exclude: patternsOf(exclude).filter((pattern) => pattern !== null),
    // `.default` was already undefined with `esModule: false`.
    isMigrated: !!use && !use.options?.get("esModule")?.is("false"),
    isUnreadable: known.length !== tests.length,
  };
}

// A rule of the configuration. Nested rules also need the test of the outer one.
export function fileRuleOf(rule: SgNode<Js>, use: LoaderUse | undefined): FileRule | null {
  // These run before the loader that makes the module, or already gave the value
  // itself.
  if (staticString(findPair(rule, "enforce")?.field("value")) === "pre") return null;
  if (!use && staticString(findPair(rule, "type")?.field("value"))?.startsWith("asset")) return null;
  let test = findPair(rule, "test")?.field("value");
  for (let node = rule.parent(); node && !test; node = node.parent()) {
    if (node.is("object")) test = findPair(node, "test")?.field("value");
  }
  return fileRule(test, findPair(rule, "exclude")?.field("value"), use);
}

function matches(pattern: Pattern, path: string, whenInvalid = false): boolean {
  try {
    return new RegExp(pattern.source, pattern.flags).test(path);
  } catch {
    return whenInvalid;
  }
}

// Whether the file certainly goes through a migrated rule and through no other.
export function isMigratedAsset(file: RequestedFile, rules: FileRule[]): boolean {
  const { path, isPartial } = file;
  const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  // An unknown folder could be the one the pattern asks for, so only the part for
  // the name counts.
  const mayMatch = (pattern: Pattern): boolean => {
    const source = pattern.source.slice(pattern.source.lastIndexOf("/") + 1);
    return matches(pattern, path) || (isPartial && matches({ ...pattern, source }, path, true));
  };
  const isMigrated = rules.some((rule) => {
    if (!rule.isMigrated || rule.isUnreadable || rule.exclude.some(mayMatch)) return false;
    return rule.test
      ? rule.test.some((pattern) => matches(pattern, path))
      : ASSET_EXTENSIONS.includes(extension);
  });
  const hasOther = rules.some(
    (rule) =>
      !rule.isMigrated &&
      !rule.exclude.some((pattern) => matches(pattern, path)) &&
      (!rule.test || rule.test.some(mayMatch)),
  );
  return isMigrated && !hasOther;
}
