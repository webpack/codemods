import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { findPair, keyName, namedChildren } from "@webpack/codemod-utils";

import { withoutComments } from "./resolve";

const HTML_SAMPLES = ["index.html", "index.htm", "index.ejs"];

// Whether a rule condition matches HTML files, or `whenUnreadable` when that
// can't be known.
export function matchesHtml(
  condition: SgNode<Js> | null | undefined,
  whenUnreadable: boolean,
): boolean {
  if (!condition) return whenUnreadable;
  if (condition.is("array")) {
    return withoutComments(namedChildren(condition)).some((item) =>
      matchesHtml(item, whenUnreadable),
    );
  }
  if (!condition.is("regex")) return whenUnreadable;
  try {
    const flags = condition.field("flags")?.text() ?? "";
    const regex = new RegExp(condition.field("pattern")?.text() ?? "", flags);
    return HTML_SAMPLES.some((file) => regex.test(file));
  } catch {
    return whenUnreadable;
  }
}

// Whether the file configures html-webpack-plugin, or the native HTML support
// that `html-plugins-to-native-html` replaces it with. Neither can read its
// pages from a rule that makes them an asset.
export function buildsHtml(rootNode: SgNode<Js>): boolean {
  if (rootNode.text().includes("html-webpack-plugin")) return true;
  return rootNode.findAll({ rule: { kind: "pair" } }).some((pair) => {
    const name = keyName(pair);
    const value = pair.field("value");
    if (name === "htmlFilename") return true;
    if (name === "experiments" && value?.is("object")) {
      const html = findPair(value, "html")?.field("value");
      return !!html && !html.is("false");
    }
    if (name !== "entry" || !value) return false;
    return value
      .findAll({ rule: { kind: "string_fragment" } })
      .some((fragment) => fragment.text().endsWith(".html"));
  });
}
