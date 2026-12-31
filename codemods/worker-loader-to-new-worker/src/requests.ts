import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, namedChildren, rangeOf, staticString } from "@webpack/codemod-utils";

import { attempt, fail } from "./problem";
import type { WorkerRule } from "./rules";
import { CONSTRUCTORS, LOADER } from "./rules";
import { normalize } from "./state";

const GLOBALS = ["Worker", "SharedWorker", "URL"];
const REVIEW = "Review: the worker is now a separate file, which has to have the same origin as the page";
// Comments that only make sense above the import.
const DIRECTIVES = ["eslint-disable-next-line", "@ts-ignore", "@ts-expect-error"];

// An import of a file that could be a worker.
export interface WorkerRequest {
  // As the code writes it.
  text: string;
  // The file, from the root of the project when the request is relative.
  path: string;
  isRelative: boolean;
  // Whether it names the loader: `worker-loader!./worker.js`.
  isInline: boolean;
  // Why it can't be migrated, if it can't.
  problem: string | null;
  // Whether the file has `import` or `export`, so that it can't be CommonJS.
  isInModule: boolean;
}

// How the loader made the worker.
type Settings = Omit<WorkerRule, "test" | "exclude" | "folders">;

interface FoundRequest {
  request: WorkerRequest;
  // Writes `new Worker(new URL(…))` where the code creates the worker.
  migrate: (editor: ConfigEditor, rule: Settings | undefined) => void;
}

interface Binding {
  name: string;
  statement: SgNode<Js>;
}

function joinPath(folder: string, request: string): string {
  const segments: string[] = [];
  for (const part of `${folder}/${request}`.split("/")) {
    if (part === ".." && segments.length) segments.pop();
    else if (part && part !== ".") segments.push(part);
  }
  return `/${segments.join("/")}`;
}

function pathOf(file: string, filename: string): string {
  if (!file.startsWith(".")) return `/${file}`;
  const path = normalize(filename);
  return joinPath(path.slice(0, path.lastIndexOf("/") + 1), file);
}

interface ReadRequest {
  file: string;
  isInline: boolean;
  // What `new URL()` takes: the file, with the other loaders of the request.
  specifier: string;
  // The options in the request.
  query: string;
  isLast: boolean;
}

// Null when the rules of the configuration don't apply to the file.
function readRequest(text: string): ReadRequest | null {
  const isInline = text.includes(LOADER);
  const prefix = ["!!", "-!", "!"].find((start) => text.startsWith(start)) ?? "";
  if (!isInline && prefix.length > 1) return null;
  const [first, ...rest] = text.slice(prefix.length).split("!");
  const file = rest.at(-1) ?? first;
  const [name, query = ""] = first.split("?");
  // Loaders run from last to first, and this one makes the module.
  const isLast = isInline ? name === LOADER && !rest.join("!").includes(LOADER) : !rest.length;
  const specifier = isInline && rest.length > 1 ? prefix + rest.join("!") : file;
  return { file, isInline, specifier, query: isInline ? query : "", isLast };
}

// The options in a request: `?inline=no-fallback&filename=worker.js`.
function readQuery(query: string): Pick<WorkerRule, "constructorName" | "isInlined" | "isEsModule"> {
  const options = new Map(
    query.split("&").filter(Boolean).map((part) => {
      const [name, value = "true"] = part.split("=");
      return [name, value];
    }),
  );
  const known = ["chunkFilename", "esModule", "fallback", "filename", "inline", "name", "publicPath", "worker"];
  const constructorName = options.get("worker") ?? "Worker";
  if (![...options.keys()].every((name) => known.includes(name)) || !CONSTRUCTORS.includes(constructorName)) {
    fail("the request has options the codemod can't read");
  }
  return {
    constructorName,
    isInlined: (options.get("inline") ?? "false") !== "false",
    isEsModule: options.get("esModule") !== "false",
  };
}

function identifiersNamed(rootNode: SgNode<Js>, name: string): SgNode<Js>[] {
  const kinds = ["identifier", "shorthand_property_identifier", "type_identifier"] as const;
  return rootNode
    .findAll({ rule: { any: kinds.map((kind) => ({ kind })) } as never })
    .filter((node) => node.text() === name);
}

// `name.default`, or the node itself.
function withDefault(node: SgNode<Js>): SgNode<Js> {
  const member = node.parent();
  const isAccess =
    member?.is("member_expression") &&
    member.field("object")?.id() === node.id() &&
    member.field("property")?.text() === "default";
  return isAccess ? member : node;
}

// `new Name()`, from what it creates.
function newExpressionOf(node: SgNode<Js>): SgNode<Js> | null {
  let current = withDefault(node);
  while (current.parent()?.is("parenthesized_expression")) current = current.parent()!;
  const parent = current.parent();
  if (!parent?.is("new_expression") || parent.field("constructor")?.id() !== current.id()) {
    return null;
  }
  const args = parent.field("arguments");
  return args && namedChildren(args).length ? null : parent;
}

function isType(node: SgNode<Js>): boolean {
  return (node.kind() as string) === "type_identifier";
}

// The name `export { default as Name } from "…"` gives, or "default".
function exportedNameOf(statement: SgNode<Js>): string {
  const specifiers = statement.findAll({ rule: { kind: "export_specifier" } });
  const [specifier] = specifiers;
  if (specifiers.length !== 1 || specifier.field("name")?.text() !== "default") {
    fail("the export has more than the worker");
  }
  return specifier.field("alias")?.text() ?? "default";
}

// A function that creates the worker, as the loader exported. TypeScript only
// takes `new` with a function that has this type.
function factory(created: string, { constructorName }: Settings, isTypeScript: boolean): string {
  const code = `function () { return ${created}; }`;
  return isTypeScript ? `${code} as unknown as new () => ${constructorName}` : code;
}

function namedFactory(name: string, created: string, settings: Settings, isTypeScript: boolean): string {
  if (isTypeScript) return `const ${name} = ${factory(created, settings, isTypeScript)};`;
  return `function ${name}() {\n  return ${created};\n}`;
}

// The only name the statement declares, for the default export of the file.
function bindingOf(request: SgNode<Js>): Binding | null {
  const parent = request.parent();
  if (parent?.is("import_statement")) {
    const clause = parent.children().find((child) => child.is("import_clause"));
    const [name, ...others] = clause ? namedChildren(clause) : [];
    if (!name || others.length) return null;
    if (name.is("identifier")) return { name: name.text(), statement: parent };
    const [specifier, ...rest] = name.is("named_imports") ? namedChildren(name) : [];
    const alias = specifier?.field("alias");
    if (!alias || rest.length || specifier.field("name")?.text() !== "default") return null;
    return { name: alias.text(), statement: parent };
  }
  // `import Name = require("…")`
  if ((parent?.kind() as string) === "import_require_clause") {
    const name = parent!.children().find((child) => child.is("identifier"));
    const statement = parent!.parent();
    return name && statement ? { name: name.text(), statement } : null;
  }
  const call = parent?.parent();
  const declarator = call && withDefault(call).parent();
  const statement = declarator?.is("variable_declarator") ? declarator.parent() : null;
  const name = declarator?.field("name");
  if (!statement || !name?.is("identifier") || statement.parent()?.is("export_statement")) {
    return null;
  }
  const count = namedChildren(statement).filter((child) => child.is("variable_declarator")).length;
  return count === 1 ? { name: name.text(), statement } : null;
}

// Whether the code has its own `Worker` or `URL`, other than the workers.
function hidesGlobals(rootNode: SgNode<Js>, bindings: Binding[]): boolean {
  const statements = new Set(bindings.map(({ statement }) => statement.id()));
  const declares = [
    "import_clause", "import_specifier", "namespace_import", "variable_declarator",
    "function_declaration", "class_declaration", "formal_parameters", "required_parameter",
  ];
  const names = rootNode
    .findAll({
      rule: {
        any: [
          { kind: "identifier" },
          { kind: "type_identifier" },
          { kind: "shorthand_property_identifier_pattern" },
        ],
      } as never,
    })
    .filter((node) => GLOBALS.includes(node.text()));
  return names.some((node) => {
    const parent = node.parent();
    if (!node.is("shorthand_property_identifier_pattern")) {
      if (!parent || !declares.includes(parent.kind())) return false;
      if (parent.is("variable_declarator") && parent.field("name")?.id() !== node.id()) return false;
    }
    return !node.ancestors().some((ancestor) => statements.has(ancestor.id()));
  });
}

function newWorker(request: SgNode<Js>, settings: Settings): string {
  const quote = request.text()[0];
  const { specifier } = readRequest(staticString(request) ?? "") ?? { specifier: "" };
  // Every worker would share the chunk that webpack names after `name`.
  const file = specifier.split("/").at(-1)?.split(".")[0];
  const hasName = settings.constructorOptions?.includes("name:");
  const comments = [
    ...(settings.isInlined ? [`/* ${REVIEW} */ `] : []),
    ...(hasName ? [`/* webpackChunkName: "${file}" */ `] : []),
  ].join("");
  const options = settings.constructorOptions ? `, ${settings.constructorOptions}` : "";
  const url = `new URL(${quote}${specifier}${quote}, import.meta.url)`;
  return `new ${settings.constructorName}(${comments}${url}${options})`;
}

function removeDirective(editor: ConfigEditor, statement: SgNode<Js>): void {
  const comment = statement.prev();
  if (!comment?.is("comment")) return;
  if (!DIRECTIVES.some((directive) => comment.text().includes(directive))) return;
  editor.removeText({ start: rangeOf(comment).start, end: rangeOf(statement).start });
}

// A name for the function that nothing in the file has.
function freeName(name: string, rootNode: SgNode<Js>): string {
  if (!GLOBALS.includes(name)) return name;
  const free = `Create${name}`;
  if (identifiersNamed(rootNode, free).length) fail(`the file already has a \`${free}\``);
  return free;
}

function rename(editor: ConfigEditor, use: SgNode<Js>, name: string): void {
  const parent = use.parent();
  if (use.is("shorthand_property_identifier")) editor.replace(use, `${use.text()}: ${name}`);
  else if (parent?.is("export_specifier") && !parent.field("alias")) {
    editor.replace(use, `${name} as ${use.text()}`);
  } else editor.replace(use, name);
}

// How to migrate the uses of a worker. Fails when some have no equivalent.
function migrationOf(
  node: SgNode<Js>,
  binding: Binding | null,
  rootNode: SgNode<Js>,
  isTypeScript: boolean,
): (editor: ConfigEditor, settings: Settings) => void {
  const parent = node.parent();
  if (parent?.is("export_statement")) {
    const exported = exportedNameOf(parent);
    const name = exported === "default" ? exported : freeName(exported, rootNode);
    return (editor, settings) => {
      const created = newWorker(node, settings);
      if (name === "default") {
        const code = factory(created, settings, isTypeScript);
        return editor.replace(parent, `export default ${isTypeScript ? `(${code});` : code}`);
      }
      const code = namedFactory(name, created, settings, isTypeScript);
      const lines = name === exported ? [`export ${code}`] : [code, `export { ${name} as ${exported} };`];
      if (isTypeScript && name === exported) {
        lines.push(`export type ${name} = ${settings.constructorName};`);
      }
      editor.replace(parent, lines.join("\n"));
    };
  }

  if (binding) {
    const { name, statement } = binding;
    const isDeclaration = (use: SgNode<Js>): boolean =>
      use.ancestors().some((ancestor) => ancestor.id() === statement.id());
    const uses = identifiersNamed(rootNode, name).filter((use) => !isDeclaration(use));
    const isShadowed = uses.some(
      (use) => use.parent()?.is("variable_declarator") && use.parent()?.field("name")?.id() === use.id(),
    );
    if (isShadowed) fail(`\`${name}\` is declared more than once`);
    if (uses.every((use) => isType(use) || newExpressionOf(use))) {
      return (editor, settings) => {
        for (const use of uses) {
          const created = isType(use) ? null : newExpressionOf(use);
          editor.replace(created ?? use, created ? newWorker(node, settings) : settings.constructorName);
        }
        removeDirective(editor, statement);
        editor.removeBindingIfUnused(binding);
      };
    }
    // The code also passes it around. The loader exported a function as well.
    if (uses.every((use) => withDefault(use).id() === use.id())) {
      const free = freeName(name, rootNode);
      return (editor, settings) => {
        for (const use of uses) {
          if (isType(use)) editor.replace(use, settings.constructorName);
          else if (free !== name) rename(editor, use, free);
        }
        removeDirective(editor, statement);
        const created = newWorker(node, settings);
        editor.replace(statement, namedFactory(free, created, settings, isTypeScript));
      };
    }
  }

  const namespace = parent?.is("import_statement")
    ? parent.find({ rule: { kind: "namespace_import" } })
    : null;
  const call = parent?.is("arguments") ? parent.parent() : null;
  if (!namespace && !call) fail("the code doesn't only take the worker from it");
  return (editor, settings) => {
    const created = newWorker(node, settings);
    const value = factory(created, settings, isTypeScript);
    const module = `{ default: ${value} }`;
    if (namespace && parent) {
      const [name] = namedChildren(namespace);
      return editor.replace(parent, `const ${name.text()} = ${module};`);
    }
    if (!call) return;
    const own = newExpressionOf(call);
    if (own) return editor.replace(own, created);
    if (call.field("function")?.is("import")) return editor.replace(call, `Promise.resolve(${module})`);
    const read = withDefault(call);
    const isWhole = read.id() !== call.id() || !settings.isEsModule;
    const code = isWhole ? value : module;
    // `() => { … }` would take it as the body of the function.
    editor.replace(read, read.parent()?.is("arrow_function") ? `(${code})` : code);
  };
}

// The imports of files with "worker" in their path.
export function findRequests(
  rootNode: SgNode<Js>,
  filename: string,
  isTypeScript: boolean,
): FoundRequest[] {
  const isInModule = !!rootNode.find({
    rule: { any: [{ kind: "import_statement" }, { kind: "export_statement" }] },
  });
  const found = rootNode.findAll({ rule: { kind: "string" } }).flatMap((node) => {
    const text = staticString(node);
    const parent = node.parent();
    if (!text || !parent) return [];
    const callee = parent.is("arguments") ? parent.parent()?.field("function") : null;
    const isImport =
      parent.is("import_statement") ||
      parent.is("export_statement") ||
      (parent.kind() as string) === "import_require_clause" ||
      callee?.is("import") ||
      callee?.text() === "require";
    if (!isImport || parent.text().startsWith("import type ")) return [];
    const read = readRequest(text);
    if (!read) return [];
    const isNamed = pathOf(read.file, filename).toLowerCase().includes("worker");
    if (!isNamed && !read.isInline) return [];
    return [{ node, read, binding: callee?.is("import") ? null : bindingOf(node) }];
  });
  const isHidden = hidesGlobals(
    rootNode,
    found.flatMap(({ binding }) => binding ?? []),
  );
  return found.map(({ node, read, binding }) => {
    const { result, problem } = attempt(() => {
      if (!read.isLast) fail("other loaders run after it");
      const query = readQuery(read.query);
      if (isHidden) fail("the file has its own `Worker`, `SharedWorker` or `URL`");
      return { query, migrate: migrationOf(node, binding, rootNode, isTypeScript) };
    });
    return {
      request: {
        text: staticString(node) ?? "",
        path: pathOf(read.file, filename),
        isRelative: read.file.startsWith("."),
        isInline: read.isInline,
        problem,
        isInModule,
      },
      migrate: (editor, rule) => {
        if (!result) return;
        // The options of the request win over those of the rule.
        const isFromRule = rule && !read.query;
        result.migrate(editor, isFromRule ? rule : { constructorOptions: null, ...result.query });
      },
    };
  });
}
