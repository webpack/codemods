import type Html from "@codemod.com/jssg-types/langs/html";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import { endPosition, lineStart, textBetween } from "@webpack/codemod-utils";

import { normalizeFilename, scriptsForTemplate } from "./migration-state";

function attributeValue(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function templateScriptTag(src: string): string {
  return `<script defer src="${attributeValue(src)}"></script>`;
}

export function addTemplateScripts(root: SgRoot<Html>, scripts: string[]): string | null {
  if (!scripts.length) {
    return null;
  }

  const node = root.root();
  const source = node.text();
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const requested = new Map(
    scripts.map((src) => [normalizeFilename(attributeValue(src)), src] as const),
  );
  const existing = new Set<string>();

  for (const script of node.findAll({ rule: { kind: "script_element" } })) {
    const start = script.children().find((child) => child.is("start_tag"));

    for (const attribute of start?.children() ?? []) {
      if (!attribute.is("attribute")) {
        continue;
      }

      const name = attribute.children().find((child) => child.is("attribute_name"));

      if (name?.text().toLowerCase() !== "src") {
        continue;
      }

      const value = attribute
        .children()
        .find((child) => child.is("quoted_attribute_value") || child.is("attribute_value"));

      if (!value) {
        continue;
      }

      const content = value.is("quoted_attribute_value")
        ? value.children().find((child) => child.is("attribute_value"))
        : value;

      existing.add(normalizeFilename(content?.text() ?? ""));
    }
  }

  const missing = [...requested].filter(([key]) => !existing.has(key)).map(([, src]) => src);

  if (!missing.length) {
    return null;
  }

  const tags = missing.map(templateScriptTag);
  const endings = node.findAll({ rule: { kind: "end_tag" } });
  const closingTag = (name: string) =>
    endings.find((tag) =>
      tag.children().some((child) => child.is("tag_name") && child.text().toLowerCase() === name),
    );
  const closing = closingTag("head") ?? closingTag("body");
  let position = endPosition(source);
  let text = `${source.endsWith("\n") || !source ? "" : eol}${tags.join(eol)}${eol}`;

  if (closing) {
    position = closing.range().start.index;

    const start = lineStart(source, position);
    const indent = textBetween(source, start, position);

    if (/^[ \t]*$/.test(indent)) {
      position = start;
      text = tags.map((tag) => `${indent}  ${tag}${eol}`).join("");
    } else {
      text = tags.join("");
    }
  }

  return node.commitEdits([{ startPos: position, endPos: position, insertedText: text }]);
}

export default async function transform(root: SgRoot<Html>): Promise<string | null> {
  return addTemplateScripts(root, scriptsForTemplate(root.filename()));
}
