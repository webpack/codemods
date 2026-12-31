import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  cascadeRemovalTarget,
  findConfigObjectFor,
  findPair,
  indexAt,
  keyName,
  lineStart,
  loaderNameOf,
  namedChildren,
  rangeOf,
  staticString,
  textBetween,
} from "@webpack/codemod-utils";

import { fail } from "./problem";

export const LOADER = "worker-loader";
const CONSTRUCTORS = ["Worker", "SharedWorker"];
const RULE_KEYS = ["test", "include", "exclude", "use", "loader", "options", "type"];
const CHAIN_METHODS = [
  "module", "rule", "test", "include", "exclude", "add", "use", "loader", "options", "end",
];
// `publicPath` never changed where the page loads the worker from, only what the
// worker loads by itself.
const DROPPED_OPTIONS = ["chunkFilename", "esModule", "publicPath"];
const FILENAME = "workerChunkFilename";
const UNREADABLE = "it uses the loader in a way the codemod can't read";

export interface Pattern {
  source: string;
  flags: string;
}

// What the workflow keeps about a rule to know which imports are workers.
export interface WorkerRule {
  test: Pattern[];
  exclude: Pattern[];
  constructorName: string;
  // The source of the second argument of the constructor.
  constructorOptions: string | null;
}

interface FoundRule {
  rule: WorkerRule;
  // Whether it names its workers, which webpack does for all of them.
  setsFilename: boolean;
  // Takes the loader out of the configuration.
  remove: (editor: ConfigEditor) => void;
}

function withoutComments(nodes: SgNode<Js>[]): SgNode<Js>[] {
  return nodes.filter((node) => !node.is("comment"));
}

function patternsOf(condition: SgNode<Js> | null | undefined): (Pattern | null)[] {
  if (!condition) return [];
  if (condition.is("array")) return withoutComments(namedChildren(condition)).flatMap(patternsOf);
  if (!condition.is("regex")) return [null];
  const source = condition.field("pattern")?.text() ?? "";
  return [{ source, flags: condition.field("flags")?.text() ?? "" }];
}

// Only files with "worker" in their path are looked at, so the pattern has to
// ask for it.
function isForWorkers(pattern: Pattern | null): pattern is Pattern {
  const source = pattern?.source.toLowerCase() ?? "";
  return source.includes("worker") && !source.includes("worker|") && !source.includes("|worker");
}

interface LoaderOptions extends Pick<WorkerRule, "constructorName" | "constructorOptions"> {
  filename: string | null;
}

function readConstructor(value: SgNode<Js>, options: LoaderOptions): void {
  const type = value.is("object") ? findPair(value, "type")?.field("value") : value;
  options.constructorName = staticString(type) ?? "";
  const written = value.is("object") ? findPair(value, "options")?.field("value") : null;
  if (written) {
    const members = withoutComments(namedChildren(written));
    // webpack also names the chunk with `name`, and all of them would share it.
    const isStatic = members.every(
      (member) => member.is("pair") && staticString(member.field("value")),
    );
    if (!written.is("object") || !isStatic || findPair(written, "name")) {
      fail("the options of `worker` have a `name` or aren't literal");
    }
    if (members.length) {
      options.constructorOptions = `{ ${members.map((member) => member.text()).join(", ")} }`;
    }
  }
  if (!CONSTRUCTORS.includes(options.constructorName)) {
    fail("`worker` is neither `Worker` nor `SharedWorker`");
  }
}

function readOptions(node: SgNode<Js> | null | undefined): LoaderOptions {
  const options: LoaderOptions = {
    constructorName: "Worker",
    constructorOptions: null,
    filename: null,
  };
  if (!node) return options;
  if (!node.is("object")) fail("the options of the loader aren't literal");
  for (const member of withoutComments(namedChildren(node))) {
    const value = member.is("pair") ? member.field("value") : null;
    if (!value) fail("the options of the loader aren't literal");
    const name = keyName(member) ?? "";
    if (name === "worker") {
      readConstructor(value, options);
    } else if (name === "filename") {
      const isFunction = value.is("arrow_function") || value.is("function_expression");
      if (staticString(value) === null && !isFunction) fail("`filename` isn't literal");
      options.filename = value.text();
    } else if (!DROPPED_OPTIONS.includes(name)) {
      fail(`webpack has no equivalent for the \`${name}\` option`);
    }
  }
  return options;
}

function ruleFrom(
  test: SgNode<Js> | null | undefined,
  exclude: SgNode<Js> | null | undefined,
  { constructorName, constructorOptions }: LoaderOptions,
): WorkerRule {
  const patterns = patternsOf(test);
  if (!patterns.length || !patterns.every(isForWorkers)) {
    fail("the `test` of the rule isn't a regular expression that asks for \"worker\"");
  }
  return {
    test: patterns.filter(isForWorkers),
    exclude: patternsOf(exclude).filter((pattern) => pattern !== null),
    constructorName,
    constructorOptions,
  };
}

// Removes a statement, with its line when nothing else is there.
function removeStatement(editor: ConfigEditor, statement: SgNode<Js>): void {
  let { start, end } = rangeOf(statement);
  const lineBreak = editor.source.startsWith(editor.eol, indexAt(editor.source, end));
  const first = lineStart(editor.source, start);
  if (lineBreak && !textBetween(editor.source, first, start).trim()) {
    start = first;
    end += editor.eol.length;
  }
  editor.removeText({ start, end });
}

// The statement of `config.module.rules.push(rule)`.
function pushStatementOf(rule: SgNode<Js>): SgNode<Js> | null {
  const args = rule.parent();
  const call = args?.is("arguments") ? args.parent() : null;
  const callee = call?.field("function");
  if (!callee?.is("member_expression") || !call?.parent()?.is("expression_statement")) return null;
  const isRules = !!callee.field("object")?.text().endsWith("rules");
  const method = callee.field("property")?.text() ?? "";
  return isRules && ["push", "unshift"].includes(method) ? call.parent() : null;
}

// Where the name of the workers goes.
function filenameTarget(rule: SgNode<Js>): { node: SgNode<Js>; isNew: boolean } {
  const config = findConfigObjectFor(rule);
  const hasSpread = (node: SgNode<Js>): boolean =>
    namedChildren(node).some((member) => !member.is("pair") && !member.is("comment"));
  const output = config && findPair(config, "output")?.field("value");
  if (config && !output && !hasSpread(config)) return { node: config, isNew: true };
  if (output?.is("object") && !hasSpread(output) && !findPair(output, FILENAME)) {
    return { node: output, isNew: false };
  }
  return fail(`\`filename\` can't be moved to \`output.${FILENAME}\``);
}

// The rule with the loader, from the name of the loader in it.
function findRule(name: SgNode<Js>): FoundRule {
  const call = name.parent()?.parent();
  const loader = call?.is("call_expression") && loaderNameOf(call) === LOADER ? call : name;
  const holder = loader.parent();
  const isKey = !!holder?.is("pair") && keyName(holder) === "loader";
  const entry = isKey ? holder.parent() : loader;
  const list = entry?.parent()?.is("array") ? entry.parent() : null;
  const usePair = (list ?? entry)?.parent();
  const isEntry = !!usePair?.is("pair") && keyName(usePair) === "use";
  if (!entry || (!isKey && !isEntry)) return fail(UNREADABLE);
  const rule = isEntry ? usePair.parent() : entry;
  if (!rule?.is("object")) return fail(UNREADABLE);

  // A spread or a shorthand could hold any of them.
  const isKnown = (node: SgNode<Js>, keys: string[]): boolean =>
    withoutComments(namedChildren(node)).every((member) =>
      member.is("pair")
        ? keys.includes(keyName(member) ?? "")
        : ["include", "exclude"].includes(member.text()),
    );
  if (
    !isKnown(rule, RULE_KEYS) ||
    (isEntry && entry.is("object") && !isKnown(entry, ["loader", "options"]))
  ) {
    fail("the rule has other settings");
  }
  // Loaders run from last to first, and this one makes the module.
  const entries = isEntry && list ? withoutComments(namedChildren(list)) : [entry];
  if (entries[0].id() !== entry.id()) fail("another loader runs after it");

  const pushed = pushStatementOf(rule);
  if (!rule.parent()?.is("array") && !pushed) fail("the rule is inside a condition or a variable");
  const options = readOptions(entry.is("object") ? findPair(entry, "options")?.field("value") : null);
  const target = options.filename ? filenameTarget(rule) : null;
  const found = ruleFrom(
    findPair(rule, "test")?.field("value"),
    findPair(rule, "exclude")?.field("value"),
    options,
  );

  return {
    rule: found,
    setsFilename: !!options.filename,
    remove: (editor) => {
      if (entries.length > 1) editor.markForRemoval(entry);
      else if (pushed && withoutComments(namedChildren(rule.parent()!)).length === 1) {
        removeStatement(editor, pushed);
      } else editor.markForRemoval(cascadeRemovalTarget(rule));
      if (!target) return;
      const setting = `${FILENAME}: ${options.filename}`;
      editor.insertIntoObject(target.node, (indent, unit) => {
        if (!target.isNew) return [setting];
        return [indent ? `output: {\n${indent}${unit}${setting},\n${indent}}` : `output: { ${setting} }`];
      });
    },
  };
}

// A webpack-chain rule, as in Vue CLI's `chainWebpack`, when its statement has
// nothing else.
function findChainRule(statement: SgNode<Js>): FoundRule {
  const steps = new Map<string, SgNode<Js>[]>();
  let current: SgNode<Js> = namedChildren(statement)[0];
  while (["call_expression", "member_expression"].includes(current.kind())) {
    const call: SgNode<Js> | null = current.is("call_expression") ? current : null;
    const callee: SgNode<Js> | null = call ? call.field("function") : current;
    const receiver: SgNode<Js> | null | undefined = callee?.is("member_expression")
      ? callee.field("object")
      : null;
    const name = callee?.is("member_expression") ? (callee.field("property")?.text() ?? "") : "";
    if (!receiver || !CHAIN_METHODS.includes(name)) return fail("the rule has other settings");
    const args = call?.field("arguments");
    const values = args ? withoutComments(namedChildren(args)) : [];
    if (steps.has(name) && !["include", "exclude", "add", "end"].includes(name)) {
      fail("the rule has other loaders");
    }
    steps.set(name, values);
    current = receiver;
  }
  const [name] = steps.get("rule") ?? [];
  if (!current.is("identifier") || !name || staticString(steps.get("loader")?.[0]) !== LOADER) {
    fail(UNREADABLE);
  }
  // Other statements can add to the same rule.
  const rootNode = statement.ancestors().at(-1) ?? statement;
  const others = rootNode
    .findAll({ rule: { pattern: "$CHAIN.rule($NAME)" } })
    .filter((node) => staticString(node.getMatch("NAME")) === staticString(name));
  if (others.length !== 1) fail("other code changes the same rule");
  const options = readOptions(steps.get("options")?.[0]);
  const rule = ruleFrom(steps.get("test")?.[0], null, options);
  return {
    rule,
    setsFilename: !!options.filename,
    remove: (editor) => {
      if (!options.filename) removeStatement(editor, statement);
      else {
        const output = `${current.text()}.output`;
        editor.replace(statement, `${output}.set("${FILENAME}", ${options.filename});`);
      }
    },
  };
}

// The rules of a configuration that use the loader. Fails when it uses it in
// another way.
export function findRules(rootNode: SgNode<Js>): FoundRule[] {
  const rules = new Map<number, FoundRule>();
  for (const node of rootNode.findAll({ rule: { kind: "string" } })) {
    const parent = node.parent();
    if (!node.text().includes(LOADER)) continue;
    // Requests, and `declare module "worker-loader!*"`, which the JavaScript
    // types don't have.
    if (node.text().includes("!") || (parent?.kind() as string) === "module") continue;
    if (parent?.is("import_statement")) fail(UNREADABLE);
    const statement = node.ancestors().find((ancestor) => ancestor.is("expression_statement"));
    const isChain = parent?.is("arguments") && !!statement?.find({
      rule: { pattern: "$RULE.use($NAME).loader($LOADER)" },
    });
    const key = isChain ? statement!.id() : node.id();
    if (rules.has(key)) continue;
    const found = isChain ? findChainRule(statement!) : findRule(node);
    rules.set(key, found);
  }
  const found = [...rules.values()];
  if (found.length > 1 && found.some((rule) => rule.setsFilename)) {
    fail("several rules use the loader and one sets `filename`, which is for every worker now");
  }
  return found;
}
