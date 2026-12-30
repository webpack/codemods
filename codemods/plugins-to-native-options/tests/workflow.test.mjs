import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const workspace = fileURLToPath(new URL("../", import.meta.url));
const fixture = path.join(workspace, "tests/integration/project");
const files = readdirSync(fixture, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(fixture, path.join(entry.parentPath, entry.name)));

function runWorkflow(target, dryRun = false) {
  assert.ok(process.env.npm_execpath, "Run this test through npm run test:integration");
  execFileSync(process.execPath, [
    process.env.npm_execpath, "exec", "--", "codemod", "workflow", "run",
    "--workflow", path.join(workspace, "workflow.yaml"), "--target", target,
    "--allow-dirty", "--no-interactive", "--disable-analytics",
    ...(dryRun ? ["--dry-run"] : []),
  ], { cwd: workspace, encoding: "utf8", timeout: 120_000, stdio: "pipe" });
}

test("workflow removes only the packages it replaced everywhere", () => {
  const target = mkdtempSync(path.join(tmpdir(), "webpack-native-options-"));
  const read = (file) => readFileSync(path.join(target, file), "utf8");
  const dependencies = (file) => Object.keys(JSON.parse(read(file)).devDependencies);
  try {
    cpSync(fixture, target, { recursive: true });
    execFileSync("git", ["init", "--quiet", target]);
    runWorkflow(target, true);
    for (const file of files) {
      assert.equal(read(file), readFileSync(path.join(fixture, file), "utf8"), `dry run modified ${file}`);
    }

    runWorkflow(target);
    assert.match(read("packages/app/webpack.config.js"), /externalsPresets: \{ nodeModules: true \}/);
    assert.deepEqual(dependencies("packages/app/package.json"), ["webpack"]);
    // Its tsconfig plugin has a relative configFile, so it stays in use.
    assert.deepEqual(dependencies("packages/kept/package.json"), ["tsconfig-paths-webpack-plugin", "webpack"]);
    // An npm script still loads the package.
    assert.deepEqual(dependencies("packages/script/package.json"), ["webpack", "webpack-node-externals"]);
    // The root manifest serves every package below it.
    assert.deepEqual(dependencies("package.json"), ["tsconfig-paths-webpack-plugin", "webpack"]);

    const once = files.map(read);
    runWorkflow(target);
    assert.deepEqual(files.map(read), once, "a second run changed the project");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});
