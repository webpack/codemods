import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  findPair,
  lineIndent,
  loaderNameOf,
  namedChildren,
  staticString,
  unwrapFilterCall,
} from "@webpack/codemod-utils";
import { LOADER_NAME } from "./options";

export const RAW_LOADER = "raw-loader";
const JAVASCRIPT_TYPE = "javascript/auto";

function listOf(node: SgNode<Js> | null | undefined): SgNode<Js>[] {
  if (!node) {
    return [];
  }

  return node.is("array") ? namedChildren(node).filter((child) => !child.is("comment")) : [node];
}

// Whether one of the condition's regexes matches the file. Conditions of other
// kinds don't count.
function matches(condition: SgNode<Js> | null | undefined, file: string): boolean {
  return listOf(condition).some((node) => {
    if (!node.is("regex")) {
      return false;
    }

    try {
      const flags = node.field("flags")?.text() ?? "";

      return new RegExp(node.field("pattern")?.text() ?? "", flags).test(file);
    } catch {
      return false;
    }
  });
}

function pathOf(template: string): string {
  const parts = template.split("/").filter((part) => part && part !== "." && part !== "..");

  return `/${parts.join("/")}`;
}

// The end of the template's path, on any system.
function templateRegex(template: string): string {
  const escaped = [...pathOf(template)].map((character) => {
    if (character === "/") {
      return "[\\\\/]";
    }

    return "\\^$.*+?()[]{}|".includes(character) ? `\\${character}` : character;
  });

  return `/${escaped.join("")}$/`;
}

// The loaders of a rule that turns HTML files into JavaScript on its own.
// Rules with html-loader have their own migration.
function javascriptLoadersOf(rule: SgNode<Js>): (string | null)[] | null {
  const type = findPair(rule, "type")?.field("value");

  if (type && staticString(type) !== JAVASCRIPT_TYPE) {
    return null;
  }

  const use = findPair(rule, "use")?.field("value");
  const entries = use ? listOf(unwrapFilterCall(use)) : findPair(rule, "loader") ? [rule] : [];
  const names = entries.map(loaderNameOf);

  return names.length && !names.includes(LOADER_NAME) ? names : null;
}

// A rule whose only work is raw-loader's, which `asset/source` does as well.
function onlyReadsSource(rule: SgNode<Js>): boolean {
  const loaders = javascriptLoadersOf(rule);

  return loaders?.length === 1 && loaders[0] === RAW_LOADER;
}

// The template's path. raw-loader in front of it isn't needed: native HTML
// reads the file as it is.
export function templatePath(template: string): string {
  const prefix = `!!${RAW_LOADER}!`;

  return template.startsWith(prefix) ? template.slice(prefix.length) : template;
}

function rulesMatching(configObject: SgNode<Js>, file: string): SgNode<Js>[] {
  const moduleValue = findPair(configObject, "module")?.field("value");
  const objects = moduleValue?.findAll({ rule: { kind: "object", has: { kind: "pair" } } }) ?? [];

  return objects.filter(
    (rule) =>
      matches(findPair(rule, "test")?.field("value"), file) &&
      !matches(findPair(rule, "exclude")?.field("value"), file) &&
      javascriptLoadersOf(rule) !== null,
  );
}

// Whether html-webpack-plugin gets the template from a loader whose work native
// HTML can't do, such as handlebars-loader.
export function needsTemplateLoader(configObject: SgNode<Js>, template: string): boolean {
  if (template.includes("!")) {
    return true;
  }

  return rulesMatching(configObject, pathOf(template)).some((rule) => !onlyReadsSource(rule));
}

// Native HTML parses every `.html` file as a page, unless a rule gives it
// another type. raw-loader becomes `asset/source`, which leaves the template
// alone, and other loaders must say that they return JavaScript. Returns
// whether it replaced raw-loader.
export function keepHtmlRules(
  editor: ConfigEditor,
  configObject: SgNode<Js>,
  template: string | null,
): boolean {
  let replacedRawLoader = false;
  const files = template === null ? ["/file.html"] : ["/file.html", pathOf(template)];
  const rules = new Map(
    files.flatMap((file) => rulesMatching(configObject, file)).map((rule) => [rule.id(), rule]),
  );

  for (const rule of rules.values()) {
    const testPair = findPair(rule, "test");

    if (!testPair) {
      continue;
    }

    const added: string[] = [];
    const test = testPair.field("value");

    if (template !== null && matches(test, pathOf(template))) {
      const regex = templateRegex(template);
      const exclude = findPair(rule, "exclude")?.field("value");

      if (exclude) {
        const items = [...listOf(exclude).map((item) => item.text()), regex];

        editor.replace(exclude, `[${items.join(", ")}]`);
      } else {
        added.push(`exclude: ${regex}`);
      }
    }

    const isMultiline = rule.range().start.line !== rule.range().end.line;
    const separator = isMultiline
      ? `,\n${lineIndent(editor.source, testPair.range().start.index)}`
      : ", ";
    const loaderPair = findPair(rule, "use") ?? findPair(rule, "loader");
    const typePair = findPair(rule, "type");

    if (loaderPair && onlyReadsSource(rule)) {
      const optionsPair = findPair(rule, "options");

      editor.replace(loaderPair, 'type: "asset/source"');

      for (const pair of [typePair, optionsPair]) {
        if (pair) {
          editor.markForRemoval(pair);
        }
      }

      replacedRawLoader = true;
    } else if (!typePair) {
      added.push(`type: "${JAVASCRIPT_TYPE}"`);
    }

    if (added.length) {
      editor.insertAfter(testPair, ["", ...added].join(separator));
    }
  }

  return replacedRawLoader;
}
