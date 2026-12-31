import type Json from "@codemod.com/jssg-types/langs/json";
import type { SgRoot } from "@codemod.com/jssg-types/main";

import { updateManifest } from "../src/package-json";
import { completed } from "../src/state";
import { RULE } from "./workflow";

// Stands in for what the other steps record in a real run.
export default async function transform(root: SgRoot<Json>): Promise<string | null> {
  const manifest = root.filename().replaceAll("\\", "/");
  const folder = manifest.slice(0, manifest.lastIndexOf("/") + 1);
  const request = { text: "", path: "/src/a.worker.js", isRelative: true, isInline: false, problem: null, isInModule: true };
  const isInlineLeft = manifest.includes("still-used");
  return updateManifest(root, {
    [`${folder}src/index.js`]: completed({
      requests: [
        { ...request, problem: manifest.includes("untouched") ? "it can't" : null },
        ...(isInlineLeft
          ? [{ ...request, path: "/src/heavy-worker.js", isInline: true, problem: "it can't" }]
          : []),
      ],
    }),
    [`${folder}webpack.config.js`]: completed({ rules: [RULE] }),
  });
}
