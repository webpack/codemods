import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgRoot } from "@codemod.com/jssg-types/main";
import type { FileRule } from "../src/file-rules";
import { updateSource } from "../src/sources";

const rule = (test: string | null, isMigrated: boolean, exclude: string[] = []): FileRule => ({
  test: test === null ? null : [{ source: test, flags: "" }],
  exclude: exclude.map((source) => ({ source, flags: "" })),
  isMigrated,
  isUnreadable: false,
});

export const RULES = [
  rule("\\.(png|jpe?g|svg)$", true),
  rule("\\.svg$", false),
  rule("\\/icons\\/.*\\.jpg$", false),
  rule("\\.jsx?$", false),
  // A last rule for every other file, as in Create React App.
  rule(null, true, ["\\.(js|jsx)$", "\\.json$"]),
];

// Stand in for the rules that the configuration step records in a real run.
export default async function transform(root: SgRoot<Js>): Promise<string | null> {
  return updateSource(root, root.filename().includes("no-rules") ? [] : RULES);
}
