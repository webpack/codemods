import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, namedChildren, rangeOf, staticString } from "@webpack/codemod-utils";

import { type ConfigContext, assetModuleProperties } from "./asset-module";
import { type FileRule, fileRule } from "./file-rules";
import { HTML_SAMPLES, matchesFiles } from "./html";
import { type LoaderUse, loaderUseOf, loaderUseOfRequest } from "./loaders";
import { withoutComments } from "./resolve";

// Methods that already set what the asset module needs.
const CONFLICTING_METHODS = ["type", "parser", "set", "merge", "when", "batch"];

interface ChainStep {
  name: string;
  // Null for a property, like `.include`.
  args: SgNode<Js>[] | null;
  node: SgNode<Js>;
}

// One nesting level of the chain, which `.end()` leaves.
interface ChainLevel {
  // The expression that opened it.
  opener: SgNode<Js>;
  steps: ChainStep[];
}

function argumentsOf(call: SgNode<Js>): SgNode<Js>[] {
  const args = call.field("arguments");
  return args ? withoutComments(namedChildren(args)) : [];
}

// `config.module.rule("a").test(…)` as its root and the steps after it.
function stepsOf(expression: SgNode<Js>): { root: SgNode<Js>; steps: ChainStep[] } {
  const steps: ChainStep[] = [];
  let current = expression;
  for (;;) {
    const callee: SgNode<Js> | null = current.is("call_expression")
      ? current.field("function")
      : current;
    if (!callee?.is("member_expression")) break;
    const receiver: SgNode<Js> | null = callee.field("object");
    if (!receiver) break;
    const args = current.is("call_expression") ? argumentsOf(current) : null;
    steps.unshift({ name: callee.field("property")?.text() ?? "", args, node: current });
    current = receiver;
  }
  return { root: current, steps };
}

// The rule the expression evaluates to, following each `.end()`.
function levelOf(expression: SgNode<Js>): ChainLevel | null {
  const { root, steps } = stepsOf(expression);
  const levels: ChainLevel[] = [{ opener: root, steps: [] }];
  for (const step of steps) {
    if (step.name === "end") {
      levels.pop();
      if (!levels.length) return null;
      continue;
    }
    levels.at(-1)?.steps.push(step);
    if (!step.args || ["rule", "oneOf", "use", "plugin"].includes(step.name)) {
      levels.push({ opener: step.node, steps: [] });
    }
  }
  return levels.at(-1) ?? null;
}

function statementOf(node: SgNode<Js>): SgNode<Js> {
  let current = node;
  for (let parent = current.parent(); parent; parent = current.parent()) {
    if (parent.is("statement_block") || parent.is("program")) break;
    current = parent;
  }
  return current;
}

// The method called on the result of `call`, if any.
function nextCall(call: SgNode<Js>): { name: string; call: SgNode<Js> } | null {
  const member = call.parent();
  if (!member?.is("member_expression")) return null;
  const next = member.parent();
  if (!next?.is("call_expression")) return null;
  return { name: member.field("property")?.text() ?? "", call: next };
}

// webpack-chain rules, as in Vue CLI's `chainWebpack`:
// `rule.use("url-loader").loader("url-loader").options({ … }).end()`.
export function migrateChains(
  editor: ConfigEditor,
  context: Omit<ConfigContext, "quote">,
): { uses: LoaderUse[]; rules: FileRule[] } {
  const { rootNode } = context;
  const calls = rootNode
    .findAll({ rule: { pattern: "$RULE.use($NAME).loader($LOADER)" } })
    .flatMap((node) => {
      const rule = node.getMatch("RULE");
      const loader = node.getMatch("LOADER");
      const named = loader && loaderUseOf(loader, rootNode);
      return rule && loader && named ? [{ node, rule, loader, level: levelOf(rule) }] : [];
    });

  const migrated = new Map<number, LoaderUse>();
  for (const { node, rule, loader, level } of calls) {
    if (!level || level.steps.some((step) => step.name === "use")) continue;
    if (level.steps.some((step) => CONFLICTING_METHODS.includes(step.name))) continue;
    // Loaders added to the same rule elsewhere could run after this one, and
    // those added later in this chain could be asset loaders too.
    const statement = statementOf(node);
    const isShared = rootNode
      .findAll({ rule: { pattern: "$RULE.use($$$)" } })
      .some((other) => {
        const otherRule = other.getMatch("RULE");
        if (!otherRule || otherRule.id() === rule.id()) return false;
        if (levelOf(otherRule)?.opener.text() !== level.opener.text()) return false;
        return (
          statementOf(other).id() !== statement.id() ||
          calls.some((call) => call.rule.id() === otherRule.id())
        );
      });
    if (isShared) continue;
    // Tools using webpack-chain add html-webpack-plugin by themselves.
    const tests = level.steps.filter((step) => step.name === "test");
    if (!tests.length || tests.some((step) => matchesFiles(step.args?.[0], HTML_SAMPLES, true))) continue;

    let last = node;
    let next = nextCall(last);
    let written: SgNode<Js> | undefined;
    if (next?.name === "options") {
      [written] = argumentsOf(next.call);
      last = next.call;
      next = nextCall(last);
    }
    if (next?.name === "end") last = next.call;
    else if (next || !last.parent()?.is("expression_statement")) continue;
    const after = stepsOf(statementExpression(last)).steps.filter(
      (step) => rangeOf(step.node).end > rangeOf(last).end,
    );
    if (after.some((step) => CONFLICTING_METHODS.includes(step.name))) continue;

    const request = staticString(loader) ?? loaderUseOf(loader, rootNode)?.loader;
    const use = request ? loaderUseOfRequest(request, written, rootNode) : null;
    const quote = loader.text().includes("'") ? "'" : '"';
    const properties = use && assetModuleProperties(use, { ...context, quote });
    if (!use || !properties) continue;
    const start = rangeOf(rule).end;
    // Keep the line break the chain has before each method.
    const chain = rule.parent()?.text() ?? "";
    const separator = chain.slice(rule.text().length, chain.lastIndexOf("."));
    const text = properties
      .map(([name, value]) => `${separator}.set(${quote}${name}${quote}, ${value})`)
      .join("");
    // Two edits can't start at the same place, so the first replaces a character.
    editor.addEdit({ startPos: start, endPos: start + 1, insertedText: text });
    editor.removeText({ start: start + 1, end: rangeOf(last).end });
    migrated.set(node.id(), use);
  }
  const rules = rootNode
    .findAll({ rule: { pattern: "$RULE.use($NAME).loader($LOADER)" } })
    .map((node) => {
      const rule = node.getMatch("RULE");
      const test = rule && levelOf(rule)?.steps.find((step) => step.name === "test")?.args?.[0];
      return fileRule(test, null, migrated.get(node.id()));
    })
    // Loaders added before the migrated one are for the same rule.
    .filter((item, index, items) => {
      const isSame = (other: FileRule): boolean =>
        other.isMigrated && !!other.test && JSON.stringify(other.test) === JSON.stringify(item.test);
      return item.isMigrated || !items.some(isSame);
    });
  return { uses: [...migrated.values()], rules };
}

// The whole chain a call belongs to.
function statementExpression(call: SgNode<Js>): SgNode<Js> {
  let current = call;
  for (let parent = current.parent(); parent; parent = current.parent()) {
    if (!parent.is("member_expression") && !parent.is("call_expression")) break;
    current = parent;
  }
  return current;
}
