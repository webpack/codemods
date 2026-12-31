import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { Rule, SgNode } from "@codemod.com/jssg-types/main";
import {
  type ConfigEditor,
  type ModuleBinding,
  collectModuleBindings,
  findPair,
  lineIndent,
  namedChildren,
  staticString,
} from "@webpack/codemod-utils";

import {
  type Migration,
  definesProperty,
  hasSpread,
  membersOf,
  newPluginRule,
  pairRule,
  pluginReferenceRule,
  readOptions,
  reindent,
  unwrapExpression,
} from "./plugin-calls";

const PACKAGE_NAME = "webpack-manifest-plugin";
const EXPORT_NAMES = ["WebpackManifestPlugin", "ManifestPlugin", "default"];
const NEW_NAME = "ManifestPlugin";
const COMMENT = "Review: images and other assets are now named by their path in the sources";
const FILE_FUNCTIONS = ["filter", "map", "sort"];
const FUNCTIONS = [...FILE_FUNCTIONS, "generate", "serialize"];
// These only have an equivalent when they are off.
const DISABLED_OPTIONS = ["useEntryKeys", "useLegacyEmit", "writeToFileEmit"];
const KNOWN_OPTIONS = [
  ...FUNCTIONS,
  ...DISABLED_OPTIONS,
  "basePath",
  "fileName",
  "publicPath",
  "removeKeyHash",
  "seed",
];
// What the plugin tells about a file and webpack doesn't.
const UNKNOWN_FIELDS = ["chunk", "isAsset", "isChunk", "isInitial", "isModuleAsset"];

function withSlash(path: string): string {
  return !path || path.endsWith("/") ? path : `${path}/`;
}

// What the plugin puts before the files for a public path.
function prefixFor(publicPath: string): string {
  return JSON.stringify(publicPath === "auto" ? "" : withSlash(publicPath));
}

// The configuration a plugin is in, when it is in its `plugins`.
function configOf(call: SgNode<Js>): SgNode<Js> | null {
  const plugins = call.ancestors().find((node) => node.matches({ rule: pairRule("plugins") }));
  return plugins?.parent() ?? null;
}

// Whether other code can add to the configuration, as webpack-merge does.
function isPartial(config: SgNode<Js>): boolean {
  if (hasSpread(config) || !definesProperty(config, "entry")) return true;
  return config.parent()?.is("arguments") ?? true;
}

// The source of the public path in the configuration's `output`, or null when
// it isn't known.
function outputPublicPath(call: SgNode<Js>): string | null {
  const config = configOf(call);
  if (!config) return null;
  const output = findPair(config, "output")?.field("value");
  if (output ? !output.is("object") || hasSpread(output) : definesProperty(config, "output")) {
    return null;
  }
  const value = output && findPair(output, "publicPath")?.field("value");
  if (!value) {
    const isHidden = output && definesProperty(output, "publicPath");
    return isHidden || isPartial(config) ? null : '""';
  }
  const path = staticString(unwrapExpression(value));
  if (path === null || path.includes("[")) return null;
  return prefixFor(path);
}

function parametersOf(node: SgNode<Js>): SgNode<Js>[] {
  const single = node.field("parameter");
  const list = node.field("parameters");
  return single ? [single] : list ? membersOf(list) : [];
}

const FUNCTION: Rule<Js> = { any: [{ kind: "arrow_function" }, { kind: "function_expression" }] };
const GLOBALS = ["Array", "JSON", "Object", "String", "console"];

// Whether the function gets by with the name and the path of the files. Another
// function could use the rest when it receives one.
function isSupportedFunction(node: SgNode<Js>): boolean {
  if (!node.matches({ rule: FUNCTION })) return false;
  const names = node.findAll({
    rule: {
      any: [
        { kind: "identifier" },
        { kind: "property_identifier" },
        { kind: "shorthand_property_identifier_pattern" },
      ],
    },
  });
  if (names.some((name) => UNKNOWN_FIELDS.includes(name.text()))) return false;
  const parameters = [node, ...node.findAll({ rule: FUNCTION })]
    .flatMap(parametersOf)
    .map((parameter) => namedChildren(parameter)[0]?.text() ?? parameter.text());
  return !names.some((name) => {
    const args = name.parent();
    if (!args?.is("arguments") || !parameters.includes(name.text())) return false;
    const callee = args.parent()?.field("function");
    const object = callee?.is("member_expression") ? callee.field("object") : callee;
    // `files.reduce(…, seed)`
    return !!object?.is("identifier") && ![...parameters, ...GLOBALS].includes(object.text());
  });
}

function isSupported(options: Map<string, SgNode<Js>>): boolean {
  for (const [name, value] of options) {
    if (!KNOWN_OPTIONS.includes(name)) return false;
    if (DISABLED_OPTIONS.includes(name) && !value.is("false")) return false;
    if (FUNCTIONS.includes(name) && !isSupportedFunction(value)) return false;
  }
  const fileName = options.get("fileName");
  const path = staticString(fileName);
  // webpack only takes a path inside the output folder.
  if (fileName && (!path || path.startsWith("/") || path.includes("..") || path.includes(":"))) {
    return false;
  }
  const basePath = options.get("basePath");
  if (basePath && staticString(basePath) === null) return false;
  const seed = options.get("seed");
  // Several compilers can share the object of a variable.
  if (seed && (!seed.is("object") || hasSpread(seed))) return false;
  const removeKeyHash = options.get("removeKeyHash");
  if (removeKeyHash && !removeKeyHash.is("regex")) return false;
  const generate = options.get("generate");
  return !generate || parametersOf(generate).length <= 3;
}

// The options of webpack's plugin for a manifest that works in the same way, or
// null.
function writeOptions(editor: ConfigEditor, call: SgNode<Js>, isTypeScript: boolean): string | null {
  const options = readOptions(call.field("arguments"));
  if (!options || !isSupported(options)) return null;
  const outer = lineIndent(editor.source, call.range().start.index);
  const [option, body, nested] = [1, 2, 3].map((level) => outer + "  ".repeat(level));
  const source = (name: string): string => {
    const node = options.get(name);
    return node ? reindent(editor, node, body) : "";
  };

  const generate = options.get("generate");
  const usesEntrypoints = !!generate && parametersOf(generate).length === 3;
  const publicPath = options.get("publicPath");
  const literal = staticString(publicPath);
  let prefix = publicPath && (literal === null ? publicPath.text() : prefixFor(literal));
  let path = "file";
  if (usesEntrypoints) {
    // `generate` gets the files of the entrypoints without the public path.
    prefix ??= outputPublicPath(call) ?? undefined;
    if (!prefix) return null;
    if (prefix !== '""') path = `${prefix} + file`;
    prefix = '""';
  } else if (!prefix) {
    // webpack takes `output.publicPath` without adding the final slash, and
    // starts the files with one when it isn't set.
    const config = configOf(call);
    const output = config && findPair(config, "output")?.field("value");
    const value = output?.is("object") ? findPair(output, "publicPath")?.field("value") : null;
    const written = staticString(value);
    const known = outputPublicPath(call);
    if (known && known !== JSON.stringify(written)) prefix = known;
  }

  const basePath = withSlash(staticString(options.get("basePath")) ?? "");
  const name = basePath ? `${JSON.stringify(basePath)} + name` : "name";
  const seed = source("seed");
  const withSeed = (manifest: string): string =>
    seed ? `Object.assign(${seed}, ${manifest})` : manifest;
  const serialized = (manifest: string): string =>
    options.has("serialize")
      ? `(${source("serialize")})(${manifest})`
      : `JSON.stringify(${manifest}, null, 2)`;

  const fileName = options.get("fileName");
  const lines = ["{"];
  if (fileName) lines.push(`${option}filename: ${fileName.text()},`);
  if (prefix) lines.push(`${option}prefix: ${prefix},`);
  lines.push(`${option}// ${COMMENT}`);

  if (!["basePath", "seed", ...FUNCTIONS].some((name) => options.has(name))) {
    // Replaces the object of each asset with its file.
    lines.push(
      `${option}serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),`,
      `${outer}}`,
    );
    return lines.join("\n");
  }
  if (!generate && !FILE_FUNCTIONS.some((method) => options.has(method))) {
    const entries = `Object.entries(assets).map(([name, { file }]) => [${name}, file])`;
    lines.push(
      `${option}serialize: ({ assets }) =>`,
      `${body}${serialized(withSeed(`Object.fromEntries(${entries})`))},`,
      `${outer}}`,
    );
    return lines.join("\n");
  }

  const pair = `{ ${name === "name" ? name : `name: ${name}`}, path: ${path} }`;
  lines.push(
    `${option}serialize: ({ assets${usesEntrypoints ? ", entrypoints" : ""} }) => {`,
    `${body}const files = Object.entries(assets).map(([name, { file }]) => (${pair}));`,
  );
  let files = "files";
  for (const method of FILE_FUNCTIONS) {
    if (options.has(method)) files += `.${method}(${source(method)})`;
  }
  let manifest = withSeed(`Object.fromEntries(${files}.map((file) => [file.name, file.path]))`);
  if (generate) {
    const start = seed || "{}";
    const args = [isTypeScript ? `${start} as Record<string, any>` : start, files];
    if (usesEntrypoints) {
      args.push("entryFiles");
      lines.push(
        `${body}const entryFiles = Object.fromEntries(`,
        `${nested}Object.entries(entrypoints).map(([name, { imports }]) => [name, imports.map((key) => assets[key].file)]),`,
        `${body});`,
      );
    }
    manifest = `(${source("generate")})(${args.join(", ")})`;
  }
  lines.push(
    `${body}const manifest = ${manifest};`,
    `${body}return ${serialized("manifest")};`,
    `${option}},`,
    `${outer}}`,
  );
  return lines.join("\n");
}

function identifiersNamed(rootNode: SgNode<Js>, name: string): SgNode<Js>[] {
  return rootNode
    .findAll({ rule: { any: [{ kind: "identifier" }, { kind: "shorthand_property_identifier" }] } })
    .filter((node) => node.text() === name);
}

// Whether the statement of the binding brings nothing else.
function isAlone({ statement }: ModuleBinding): boolean {
  const names = statement.findAll({
    rule: {
      any: [
        { kind: "import_specifier" },
        { kind: "shorthand_property_identifier_pattern" },
        { kind: "pair_pattern" },
        { kind: "namespace_import" },
        { kind: "identifier", inside: { kind: "import_clause" } },
      ],
    },
  });
  return names.length <= 1;
}

export function manifestMigration(editor: ConfigEditor, isTypeScript: boolean): Migration {
  const { rootNode } = editor;
  const bindings = [
    ...collectModuleBindings(rootNode, PACKAGE_NAME),
    ...EXPORT_NAMES.slice(0, 2).flatMap((name) =>
      collectModuleBindings(rootNode, PACKAGE_NAME, name),
    ),
  ];
  const pluginCall = newPluginRule(pluginReferenceRule(PACKAGE_NAME, bindings, EXPORT_NAMES));

  const migration: Migration = {
    packageName: PACKAGE_NAME,
    bindings,
    run: () => {
      const calls = rootNode.findAll({ rule: pluginCall });
      if (!calls.length || bindings.length > 1 || !bindings.every(isAlone)) return false;
      // Its hooks would never run, so every use has to be a call.
      const [binding] = bindings;
      const isInside = (node: SgNode<Js>, outer: SgNode<Js> | null | undefined): boolean =>
        !!outer && [node, ...node.ancestors()].some((parent) => parent.id() === outer.id());
      const isCalled = (node: SgNode<Js>): boolean =>
        isInside(node, binding?.statement) ||
        calls.some((call) => isInside(node, call.field("constructor")));
      if (binding && !identifiersNamed(rootNode, binding.name).every(isCalled)) return false;

      const written = calls.map((call) => writeOptions(editor, call, isTypeScript));
      if (written.some((options) => options === null)) return false;

      const [webpack] = collectModuleBindings(rootNode, "webpack");
      const isEsm = binding?.statement.is("import_statement");
      let reference = '(require("webpack").ManifestPlugin)';
      if (webpack) {
        reference = `${webpack.name}.${NEW_NAME}`;
      } else if (binding) {
        // Node.js doesn't see the names webpack exports, only its default export.
        const added = isEsm ? "webpack" : NEW_NAME;
        if (added !== binding.name && identifiersNamed(rootNode, added).length) return false;
        reference = isEsm ? `webpack.${NEW_NAME}` : NEW_NAME;
        editor.replace(
          binding.statement,
          isEsm
            ? 'import webpack from "webpack";'
            : `const { ${NEW_NAME} } = require("webpack");`,
        );
        migration.bindings = [];
      }
      for (const [index, call] of calls.entries()) {
        editor.replace(call, `new ${reference}(${written[index]})`);
      }
      return true;
    },
  };
  return migration;
}
