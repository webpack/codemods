import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import {
  collectModuleBindings,
  findPair,
  keyName,
  namedChildren,
  staticString,
} from "@webpack/codemod-utils";

import { namedMembers, withoutComments } from "./resolve";

const PLUGIN = "html-webpack-plugin";
// What the plugin reads without a `template`, when the file exists.
const DEFAULT_TEMPLATE = "src/index.ejs";

function normalize(path: string): string {
  const parts = path.replaceAll("\\", "/").split("/");
  return `/${parts.filter((part) => part && part !== "." && part !== "..").join("/")}`;
}

// The known end of a path: a string, `path.resolve(__dirname, "src/x.html")` or
// a template that ends with one.
function pathOf(node: SgNode<Js>): string | null {
  const value = staticString(node);
  if (value !== null) return normalize(value);
  if (node.is("template_string")) {
    const last = namedChildren(node).at(-1);
    return last?.is("string_fragment") && last.text().startsWith("/")
      ? normalize(last.text())
      : null;
  }
  if (!node.is("call_expression")) return null;
  const callee = node.field("function")?.text().split(".").at(-1) ?? "";
  if (callee !== "resolve" && callee !== "join") return null;
  const args = node.field("arguments");
  const parts = args ? withoutComments(namedChildren(args)).map(staticString) : [];
  const known = parts.slice(parts.lastIndexOf(null) + 1);
  return known.length ? normalize(known.join("/")) : null;
}

// The templates of html-webpack-plugin. Null when one of them can't be read.
function templatesOf(rootNode: SgNode<Js>): string[] | null {
  const names = collectModuleBindings(rootNode, PLUGIN).map((binding) => binding.name);
  const instances = rootNode
    .findAll({ rule: { kind: "new_expression" } })
    .filter((node) => names.includes(node.field("constructor")?.text() ?? ""));
  if (!instances.length) return null;
  const templates: string[] = [];
  for (const instance of instances) {
    const args = instance.field("arguments");
    const options = args && withoutComments(namedChildren(args))[0];
    if (!options) {
      templates.push(normalize(DEFAULT_TEMPLATE));
      continue;
    }
    if (!options.is("object") || namedMembers(options).some((member) => !member.is("pair"))) {
      return null;
    }
    if (findPair(options, "templateContent")) continue;
    const template = findPair(options, "template")?.field("value");
    // `!!` in the path skips the rules.
    if (template && staticString(template)?.startsWith("!!")) continue;
    const path = template ? pathOf(template) : normalize(DEFAULT_TEMPLATE);
    if (!path) return null;
    templates.push(path);
  }
  return templates;
}

// The HTML files that html-webpack-plugin or webpack's native HTML support
// build as pages, which a rule can't make an asset. Null when they can't be
// known.
export function pagesOf(rootNode: SgNode<Js>): string[] | null {
  const pages: string[] = [];
  for (const pair of rootNode.findAll({ rule: { kind: "pair" } })) {
    if (keyName(pair) !== "entry") continue;
    for (const fragment of pair.findAll({ rule: { kind: "string_fragment" } })) {
      if (fragment.text().endsWith(".html")) pages.push(normalize(fragment.text()));
    }
  }
  if (!rootNode.text().includes(PLUGIN)) return pages;
  const templates = templatesOf(rootNode);
  return templates && [...pages, ...templates];
}

// A regular expression for the end of the page's path, on any system.
export function pageRegex(page: string): string {
  const escaped = [...page].map((character) => {
    if (character === "/") return "[\\\\/]";
    return "\\^$.*+?()[]{}|".includes(character) ? `\\${character}` : character;
  });
  return `/${escaped.join("")}$/`;
}
