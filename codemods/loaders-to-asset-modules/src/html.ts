import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { namedChildren } from "@webpack/codemod-utils";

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
