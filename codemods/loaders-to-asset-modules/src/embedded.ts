import type Html from "@codemod.com/jssg-types/langs/html";
import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Edit, SgRoot } from "@codemod.com/jssg-types/main";
import { ConfigEditor } from "@webpack/codemod-utils";
import { parse } from "codemod:ast-grep";

import { removeDefaults } from "./default-access";
import type { FileRule } from "./file-rules";
import { ASSET_LOADERS, type AssetLoader } from "./loaders";
import { migrateRequests } from "./requests";
import { recordUsage, recordedRules } from "./usage-state";

// Changes the requests in a piece of code, and notes its loaders.
type Migrate = (code: string, isTypeScript: boolean) => string;

// The fence a line opens or closes: "```", "~~~~", …
function fenceOf(line: string): string {
  const text = line.trimStart();
  const mark = ["`", "~"].find((item) => text.startsWith(item.repeat(3)));
  let length = 0;
  while (mark && text[length] === mark) length += 1;
  return text.slice(0, length);
}

// The imports of an MDX file are lines outside its code blocks.
function updateMarkdown(source: string, migrate: Migrate, note: (code: string) => void): string {
  let fence = "";
  return source
    .split("\n")
    .map((line) => {
      const mark = fenceOf(line);
      if (fence) {
        if (mark.startsWith(fence)) fence = "";
        return line;
      }
      fence = mark;
      if (mark) return line;
      // The uses of a namespace are in the rest of the file.
      if (line.startsWith("import ") && !line.includes("* as ")) return migrate(line, false);
      const isCode = line.startsWith("import ") || line.startsWith("}");
      if (isCode || line.includes("require(") || line.includes("import(")) note(line);
      return line;
    })
    .join("\n");
}

function updateScripts(root: SgRoot<Html>, migrate: Migrate): string {
  const edits: Edit[] = [];
  for (const script of root.root().findAll({ rule: { kind: "script_element" } })) {
    const code = script.children().find((child) => child.is("raw_text"));
    const tag = script.children().find((child) => child.is("start_tag"))?.text() ?? "";
    if (!code) continue;
    const isTypeScript = ["ts", "tsx"].some(
      (lang) => tag.includes(`lang="${lang}"`) || tag.includes(`lang='${lang}'`),
    );
    const text = migrate(code.text(), isTypeScript);
    if (text !== code.text()) edits.push(code.replace(text));
  }
  return edits.length ? root.root().commitEdits(edits) : root.root().text();
}

// The JavaScript inside Vue, Svelte and MDX files.
export function updateEmbedded(
  root: SgRoot<Html>,
  rules: FileRule[],
  isMarkdown: boolean,
): { output: string | null; migrated: AssetLoader[]; mentioned: AssetLoader[] } {
  const source = root.root().text();
  const migrated = new Set<AssetLoader>();
  const mentioned = new Set<AssetLoader>();
  // Requests in code the codemod can't change still need their loader.
  const note = (code: string): void => {
    for (const loader of ASSET_LOADERS) {
      if (code.includes(`${loader}!`) || code.includes(`${loader}?`)) mentioned.add(loader);
    }
  };
  const migrate: Migrate = (code, isTypeScript) => {
    const editor = new ConfigEditor(parse<Js>("typescript", code).root());
    for (const loader of migrateRequests(editor, isTypeScript)) migrated.add(loader);
    removeDefaults(editor, root.filename(), rules);
    const text = editor.hasEdits ? editor.commit() : code;
    note(text);
    return text;
  };
  const output = isMarkdown ? updateMarkdown(source, migrate, note) : updateScripts(root, migrate);
  // Expressions in the template.
  if (!isMarkdown) note(output);
  return {
    output: output === source ? null : output,
    migrated: [...migrated],
    mentioned: [...mentioned],
  };
}

export default async function transform(root: SgRoot<Html>): Promise<string | null> {
  const filename = root.filename();
  const isMarkdown = filename.endsWith(".md") || filename.endsWith(".mdx");
  const { output, ...usage } = updateEmbedded(root, recordedRules(), isMarkdown);
  recordUsage(filename, usage);
  return output;
}
