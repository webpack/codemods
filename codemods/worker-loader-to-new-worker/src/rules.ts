import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  type ModuleBinding,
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
export const CONSTRUCTORS = ["Worker", "SharedWorker"];
const RULE_KEYS = ["test", "include", "exclude", "use", "loader", "options", "type"];
const CHAIN_METHODS = [
  "module", "rule", "test", "include", "exclude", "add", "use", "loader", "options", "end",
];
// `publicPath` never changed where the page loads the worker from, only what the
// worker loads by itself.
const DROPPED_OPTIONS = ["chunkFilename", "fallback", "publicPath"];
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
  // The folders of its `include`, when only they tell the workers apart.
  folders: string[];
  constructorName: string;
  // The source of the second argument of the constructor.
  constructorOptions: string | null;
  // The loader put the code of the worker in the bundle.
  isInlined: boolean;
  // Whether `require()` gives the worker in `default`.
  isEsModule: boolean;
}

interface FoundRule {
  rule: WorkerRule;
  // The name of its workers, which webpack has for all of them.
  filename: string | null;
  // Variables that nothing may use without the rule.
  bindings: ModuleBinding[];
  // Takes the loader out of the configuration.
  remove: (editor: ConfigEditor, filename: string | null) => void;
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

// The `const` behind a name, when the file has only one.
function constantOf(name: string, rootNode: SgNode<Js>): (ModuleBinding & { value: SgNode<Js> }) | null {
  const declarators = rootNode
    .findAll({ rule: { kind: "variable_declarator" } })
    .filter((node) => node.field("name")?.text() === name);
  const [declarator] = declarators;
  const statement = declarator?.parent();
  const value = declarator?.field("value");
  if (declarators.length !== 1 || !value || !statement?.text().startsWith("const ")) return null;
  return { name, statement, value };
}

function rootOf(node: SgNode<Js>): SgNode<Js> {
  return node.ancestors().at(-1) ?? node;
}

type LoaderOptionKeys = "constructorName" | "constructorOptions" | "isInlined" | "isEsModule";

interface LoaderOptions extends Pick<WorkerRule, LoaderOptionKeys> {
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
    if (!written.is("object") || !isStatic) fail("the options of `worker` aren't literal");
    if (members.length) {
      options.constructorOptions = `{ ${members.map((member) => member.text()).join(", ")} }`;
    }
  }
  if (!CONSTRUCTORS.includes(options.constructorName)) {
    fail("`worker` is neither `Worker` nor `SharedWorker`");
  }
}

function readOptions(
  written: SgNode<Js> | null | undefined,
  bindings: ModuleBinding[] = [],
): LoaderOptions {
  const options: LoaderOptions = {
    constructorName: "Worker",
    constructorOptions: null,
    filename: null,
    isInlined: false,
    isEsModule: true,
  };
  let node = written;
  if (node?.is("identifier") || node?.is("shorthand_property_identifier")) {
    const constant = constantOf(node.text(), rootOf(node));
    if (constant) bindings.push(constant);
    node = constant?.value ?? node;
  }
  if (!node) return options;
  if (!node.is("object")) fail("the options of the loader aren't literal");
  for (const member of withoutComments(namedChildren(node))) {
    const value = member.is("pair") ? member.field("value") : null;
    if (!value) fail("the options of the loader aren't literal");
    const name = keyName(member) ?? "";
    if (name === "worker") {
      readConstructor(value, options);
    } else if (name === "esModule") {
      options.isEsModule = !value.is("false");
    } else if (name === "inline") {
      options.isInlined = !value.is("false");
    } else if (name === "filename" || name === "name") {
      const isFunction = value.is("arrow_function") || value.is("function_expression");
      if (staticString(value) === null && !isFunction) fail("`filename` isn't literal");
      options.filename = value.text();
    } else if (!DROPPED_OPTIONS.includes(name)) {
      fail(`webpack has no equivalent for the \`${name}\` option`);
    }
  }
  return options;
}

// The folders in `path.resolve(__dirname, "src/workers")`. None when some isn't
// named after the workers.
function foldersOf(include: SgNode<Js> | null | undefined): string[] {
  if (!include) return [];
  const items = include.is("array") ? withoutComments(namedChildren(include)) : [include];
  const folders = items.map((item) => {
    const args = item.is("call_expression") ? item.field("arguments") : null;
    const parts = args ? withoutComments(namedChildren(args)).slice(1) : [item];
    const texts = parts.map((part) => {
      const text = staticString(part);
      if (text !== null) return text;
      // `${__dirname}/src/workers`
      const last = part.is("template_string") ? namedChildren(part).at(-1) : null;
      return last?.is("string_fragment") ? last.text() : "";
    });
    return texts.join("/").split("/").filter((part) => part && part !== ".").join("/");
  });
  const isForWorker = (folder: string): boolean =>
    !folder.includes("..") && !!folder.split("/").at(-1)?.toLowerCase().includes("worker");
  return folders.every(isForWorker) ? folders : [];
}

function ruleFrom(
  test: SgNode<Js> | null | undefined,
  exclude: SgNode<Js> | null | undefined,
  include: SgNode<Js> | null | undefined,
  { constructorName, constructorOptions, isInlined, isEsModule }: LoaderOptions,
): WorkerRule {
  const patterns = patternsOf(test);
  const known = patterns.filter((pattern) => pattern !== null);
  const isNamed = patterns.length > 0 && patterns.every(isForWorkers);
  const folders = isNamed ? [] : foldersOf(include);
  if (known.length !== patterns.length || (!isNamed && !folders.length)) {
    fail("neither its `test` nor its `include` asks for \"worker\" in the path");
  }
  return {
    test: known,
    folders,
    isInlined,
    isEsModule,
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

function isEmpty(node: SgNode<Js>): boolean {
  const members = withoutComments(namedChildren(node));
  if (node.is("array") || node.is("object")) return !members.length;
  return ["null", "undefined", "false"].includes(node.text());
}

// The whole of `isProduction && rule` or `isProduction ? rule : null`.
function withCondition(node: SgNode<Js>): SgNode<Js> {
  let current = node;
  for (let parent = current.parent(); parent; parent = current.parent()) {
    const isGuard =
      parent.is("parenthesized_expression") ||
      (parent.is("binary_expression") && parent.field("operator")?.text() === "&&");
    if (parent.is("ternary_expression")) {
      const branches = [parent.field("consequence"), parent.field("alternative")];
      const other = branches.find((branch) => branch?.id() !== current.id());
      if (!other || !isEmpty(other)) break;
    } else if (!isGuard) break;
    current = parent;
  }
  return current;
}

// What to remove to take the rule out of the lists that have it, and the
// variable with it.
function placesOf(rule: SgNode<Js>): { places: SgNode<Js>[]; variable: SgNode<Js> | null } {
  const declarator = rule.parent();
  const name = declarator?.is("variable_declarator") ? declarator.field("name")?.text() : null;
  const constant = name ? constantOf(name, rootOf(rule)) : null;
  const uses = constant
    ? rootOf(rule)
        .findAll({ rule: { any: [{ kind: "identifier" }, { kind: "shorthand_property_identifier" }] } })
        .filter((node) => node.text() === name && node.parent()?.id() !== declarator?.id())
    : [rule];
  const places = uses.map((use) => {
    const element = withCondition(use);
    const list = element.parent();
    if (pushStatementOf(element)) return element;
    if (!list?.is("array")) return fail("the rule is used in a way the codemod can't read");
    // `...(isProduction ? [rule] : [])`
    const spread = withCondition(list).parent();
    const isOnly = withoutComments(namedChildren(list)).length === 1;
    return spread?.is("spread_element") && isOnly ? spread : element;
  });
  if (!places.length || (constant && namedChildren(constant.statement).length > 1)) {
    fail("the rule is used in a way the codemod can't read");
  }
  return { places, variable: constant?.statement ?? null };
}

// Writes the name of the workers in `output`. Null when it already has one.
function filenameWriter(place: SgNode<Js>): ((editor: ConfigEditor, filename: string) => void) | null {
  const config = findConfigObjectFor(place);
  const output = config && findPair(config, "output")?.field("value");
  const hasSpread = (node: SgNode<Js>): boolean =>
    namedChildren(node).some((member) => !member.is("pair") && !member.is("comment"));
  if (output?.is("object")) {
    if (findPair(output, FILENAME)) return null;
    return (editor, filename) =>
      editor.insertIntoObject(output, () => [`${FILENAME}: ${filename}`]);
  }
  if (!config || output || hasSpread(config)) {
    return fail(`\`filename\` can't be moved to \`output.${FILENAME}\``);
  }
  return (editor, filename) =>
    editor.insertIntoObject(config, (indent, unit) => {
      const setting = `${FILENAME}: ${filename}`;
      return [indent ? `output: {\n${indent}${unit}${setting},\n${indent}}` : `output: { ${setting} }`];
    });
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
        : ["include", "exclude", ...(node.id() === entry.id() ? ["options"] : [])].includes(member.text()),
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

  const bindings: ModuleBinding[] = [];
  const { places, variable } =
    entries.length > 1 ? { places: [entry], variable: null } : placesOf(rule);
  const shorthand = withoutComments(namedChildren(entry)).find(
    (member) => member.is("shorthand_property_identifier") && member.text() === "options",
  );
  const written = entry.is("object") ? findPair(entry, "options")?.field("value") : null;
  const options = readOptions(written ?? shorthand, bindings);
  const pushed = pushStatementOf(places[0]);
  // `config.module.rules.push(rule)`
  const [config, ...others] = pushed?.text().split(".module.rules.") ?? [];
  const isKnownConfig = !!config && others.length === 1 && !config.includes("(");
  const writeFilename = options.filename && !isKnownConfig ? filenameWriter(places[0]) : null;
  const found = ruleFrom(
    findPair(rule, "test")?.field("value"),
    findPair(rule, "exclude")?.field("value"),
    findPair(rule, "include")?.field("value"),
    options,
  );

  return {
    rule: found,
    filename: options.filename,
    bindings,
    remove: (editor, filename) => {
      for (const place of places) {
        const statement = pushStatementOf(place);
        const isOnly = withoutComments(namedChildren(place.parent()!)).length === 1;
        if (entries.length > 1) editor.markForRemoval(entry);
        else if (!statement || !isOnly) editor.markForRemoval(cascadeRemovalTarget(place));
        else if (filename && isKnownConfig) {
          editor.replace(statement, `${config}.output.${FILENAME} = ${filename};`);
        } else removeStatement(editor, statement);
      }
      if (variable) removeStatement(editor, variable);
      if (filename) writeFilename?.(editor, filename);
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
  const rule = ruleFrom(steps.get("test")?.[0], null, null, options);
  return {
    rule,
    filename: options.filename,
    bindings: [],
    remove: (editor, filename) => {
      if (!filename) removeStatement(editor, statement);
      else {
        const output = `${current.text()}.output`;
        editor.replace(statement, `${output}.set("${FILENAME}", ${filename});`);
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
  if (new Set(found.flatMap((rule) => rule.filename ?? [])).size > 1) {
    fail("several rules set `filename`, and webpack has one name for every worker");
  }
  return found;
}
