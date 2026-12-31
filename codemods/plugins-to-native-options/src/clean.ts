import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, collectModuleBindings, staticString } from "@webpack/codemod-utils";

import type { OutputOption } from "./output";
import {
  membersOf,
  newPluginRule,
  pluginReferenceRule,
  readObject,
  unwrapExpression,
} from "./plugin-calls";
import { type StaticPath, readStaticPath, relativeToOutput } from "./static-path";

const PACKAGE_NAME = "clean-webpack-plugin";
const EXPORT_NAMES = ["CleanWebpackPlugin", "default"];
// Globs that match everything in the folder they start from.
const EVERYTHING = ["", "*", "**", "**/*"];
// Logging, and settings that make no difference without
// `cleanAfterEveryBuildPatterns` or don't exist in webpack.
const IGNORED_OPTIONS = ["cleanStaleWebpackAssets", "protectWebpackAssets", "verbose"];
const IGNORED_LEGACY_OPTIONS = ["allowExternal", "beforeEmit", "verbose", "watch"];

// Expressions that are always `true` or `false`, which `clean` requires.
const BOOLEAN: Rule<Js> = {
  any: ["$A === $B", "$A !== $B", "$A == $B", "$A != $B", "!$A"].map((pattern) => ({ pattern })),
};
const NOTHING: Rule<Js> = {
  any: [{ kind: "false" }, { kind: "null" }, { kind: "undefined" }],
};

interface CleanCall {
  call: SgNode<Js>;
  condition: SgNode<Js> | null;
}

// The call in an element of `plugins`: alone, `condition && call`,
// `condition ? call : null` or `...(condition ? [call] : [])`.
function readElement(element: SgNode<Js>, pluginCall: Rule<Js>): CleanCall | null {
  const isSpread = element.is("spread_element");
  const node = unwrapExpression(isSpread ? membersOf(element)[0] : element);
  const readCall = (branch: SgNode<Js> | null): SgNode<Js> | null => {
    if (!branch) return null;
    let call = unwrapExpression(branch);
    if (isSpread) {
      const items = call.is("array") ? membersOf(call) : [];
      if (items.length !== 1) return null;
      call = unwrapExpression(items[0]);
    }
    return call.matches({ rule: pluginCall }) ? call : null;
  };

  if (node.is("ternary_expression")) {
    const call = readCall(node.field("consequence"));
    const other = node.field("alternative");
    const isNothing = isSpread
      ? other?.is("array") && !membersOf(other).length
      : other?.matches({ rule: NOTHING });
    return call && isNothing ? { call, condition: node.field("condition") } : null;
  }
  if (!isSpread && node.is("binary_expression") && node.field("operator")?.text() === "&&") {
    const call = readCall(node.field("right"));
    return call && { call, condition: node.field("left") };
  }
  const call = isSpread ? null : readCall(node);
  return call && { call, condition: null };
}

// What `keep` has to check for a glob the plugin excludes, or null for those
// it can't tell. webpack asks about each folder first, then about its contents.
function keepCheck(glob: string): string | null {
  const isPlain = (text: string): boolean =>
    !!text && !["*", "?", "[", "{", "(", "!", "\\"].some((character) => text.includes(character));
  const check = (method: string, text: string): string => `file.${method}(${JSON.stringify(text)})`;

  const path = glob.startsWith("./") ? glob.slice(2) : glob;
  if (path.startsWith("/") || path.split("/").includes("..")) return null;
  const folder = ["/**/*", "/**", "/*", "/"].find((end) => path.endsWith(end));
  if (folder) {
    const name = path.slice(0, -folder.length);
    return isPlain(name) ? check("startsWith", `${name}/`) : null;
  }
  if (isPlain(path)) return `file === ${JSON.stringify(path)}`;
  if (path.startsWith("**/*") && isPlain(path.slice(4))) return check("endsWith", path.slice(4));
  if (path.startsWith("*") && isPlain(path.slice(1)) && !path.includes("/")) {
    return `(!file.includes("/") && ${check("endsWith", path.slice(1))})`;
  }
  if (path.endsWith("*") && isPlain(path.slice(0, -1))) return check("startsWith", path.slice(0, -1));
  return null;
}

// The value of `keep`: a string is the start of the path.
function keepText(checks: string[]): string {
  const [only] = checks;
  const start = 'file.startsWith("';
  if (checks.length === 1 && only.startsWith(start)) return only.slice(start.length - 1, -1);
  const text = checks.join(" || ");
  const isWrapped = checks.length === 1 && only.startsWith("(");
  return `(file) => ${isWrapped ? text.slice(1, -1) : text}`;
}

// The checks for `cleanOnceBeforeBuildPatterns`, when it removes everything
// except some files.
function checksOf(patterns: SgNode<Js>, outputPath: StaticPath | null): string[] | null {
  if (!patterns.is("array")) return null;
  const [first, ...rest] = membersOf(patterns).map(unwrapExpression);
  const start = first && readStaticPath(first);
  const cleaned = start && relativeToOutput(start, outputPath);
  // A plain string is relative to the output folder, so "" isn't one.
  if (!start || cleaned === null || !EVERYTHING.includes(cleaned)) return null;
  if (cleaned === "" && start.root === "") return null;
  const checks = rest.map((pattern) => {
    const text = staticString(pattern);
    return text?.startsWith("!") ? keepCheck(text.slice(1)) : null;
  });
  return checks.every((check) => check !== null) ? [...new Set(checks)] : null;
}

function cleanValue(isDry: boolean, checks: string[]): string {
  const options = [];
  if (isDry) options.push("dry: true");
  if (checks.length) options.push(`keep: ${keepText(checks)}`);
  return options.length ? `{ ${options.join(", ")} }` : "true";
}

function isLiteral(node: SgNode<Js> | undefined): boolean {
  return !node || node.is("true") || node.is("false");
}

function valueOfOptions(
  options: Map<string, SgNode<Js>>,
  outputPath: StaticPath | null,
): string | null {
  let checks: string[] = [];
  for (const [name, value] of options) {
    if (name === "cleanOnceBeforeBuildPatterns") {
      const read = checksOf(value, outputPath);
      if (!read) return null;
      checks = read;
    } else if (name === "cleanAfterEveryBuildPatterns") {
      // Without a pattern to remove, those that exclude files do nothing.
      const isUnused =
        value.is("array") &&
        membersOf(value).every((pattern) => staticString(pattern)?.startsWith("!"));
      if (!isUnused) return null;
    } else if (name === "dry" || name === "dangerouslyAllowCleanPatternsOutsideProject") {
      if (!isLiteral(value)) return null;
    } else if (!IGNORED_OPTIONS.includes(name)) {
      return null;
    }
  }
  // The plugin only logs when it may clean outside the project, by default.
  const dry = options.get("dry") ?? options.get("dangerouslyAllowCleanPatternsOutsideProject");
  return cleanValue(!!dry?.is("true"), checks);
}

// `new CleanWebpackPlugin(["dist"], { root: __dirname })`, before version 2.
function valueOfPaths(
  paths: SgNode<Js>,
  settings: SgNode<Js> | undefined,
  outputPath: StaticPath | null,
): string | null {
  const items = paths.is("array") ? membersOf(paths) : [paths];
  const options = settings ? readObject(settings) : new Map<string, SgNode<Js>>();
  if (items.length !== 1 || !options || !outputPath) return null;
  const excluded = options.get("exclude");
  const known = ["dry", "exclude", "root", ...IGNORED_LEGACY_OPTIONS];
  if ([...options.keys()].some((name) => !known.includes(name))) return null;
  if (!isLiteral(options.get("dry")) || (excluded && !excluded.is("array"))) return null;

  // Paths start from `root`, by default the folder of the configuration.
  let path = readStaticPath(unwrapExpression(items[0]));
  if (path?.root === "" && !path.path.startsWith("/")) {
    const rootOption = options.get("root");
    const root = rootOption ? readStaticPath(rootOption) : { root: "__dirname", path: "" };
    path = root && { root: root.root, path: `${root.path}/${path.path}` };
  }
  const cleaned = path?.root ? relativeToOutput(path, outputPath) : null;
  if (cleaned === null || !EVERYTHING.includes(cleaned)) return null;

  const names = excluded ? membersOf(excluded).map((name) => staticString(name)) : [];
  if (names.some((name) => !name || name === "." || name.includes("/"))) return null;
  const checks = names.map((name) => `file === ${JSON.stringify(name)}`);
  return cleanValue(!!options.get("dry")?.is("true"), checks);
}

function valueOf(call: SgNode<Js>, outputPath: StaticPath | null): string | null {
  const args = call.field("arguments");
  const [first, second, ...rest] = args ? membersOf(args).map(unwrapExpression) : [];
  if (!first) return "true";
  if (rest.length) return null;
  if (!first.is("object")) return valueOfPaths(first, second, outputPath);
  const options = second ? null : readObject(first);
  return options && valueOfOptions(options, outputPath);
}

function withCondition(value: string, condition: SgNode<Js> | null): string {
  if (!condition) return value;
  const node = unwrapExpression(condition);
  if (value !== "true") return `${condition.text()} ? ${value} : false`;
  return node.matches({ rule: BOOLEAN }) ? node.text() : `Boolean(${node.text()})`;
}

export function cleanOption(editor: ConfigEditor): OutputOption {
  const bindings = [
    ...collectModuleBindings(editor.rootNode, PACKAGE_NAME),
    ...collectModuleBindings(editor.rootNode, PACKAGE_NAME, "CleanWebpackPlugin"),
  ];
  const pluginCall = newPluginRule(pluginReferenceRule(PACKAGE_NAME, bindings, EXPORT_NAMES));

  return {
    packageName: PACKAGE_NAME,
    bindings,
    name: "clean",
    read: (elements, outputPath) => {
      const calls = elements.flatMap((element) => {
        const found = readElement(element, pluginCall);
        return found ? [{ element, ...found }] : [];
      });
      // Several instances can clean different files.
      if (calls.length !== 1) return null;
      const [{ element, call, condition }] = calls;
      const value = valueOf(call, outputPath);
      return value === null
        ? null
        : { element, write: () => `clean: ${withCondition(value, condition)}` };
    },
  };
}
