import type Js from "@codemod.com/jssg-types/langs/javascript";
import type { SgNode } from "@codemod.com/jssg-types/main";
import { type ConfigEditor, namedChildren, rangeOf, staticString } from "@webpack/codemod-utils";

import { attempt, fail } from "./problem";
import type { WorkerRule } from "./rules";
import { LOADER } from "./rules";
import { normalize } from "./state";

const GLOBALS = ["Worker", "SharedWorker", "URL"];
// Comments that only make sense above the import.
const DIRECTIVES = ["eslint-disable-next-line", "@ts-ignore", "@ts-expect-error"];

// An import of a file that could be a worker.
export interface WorkerRequest {
  // As the code writes it.
  text: string;
  // The file, from the root of the project when the request is relative.
  path: string;
  // Whether it names the loader: `worker-loader!./worker.js`.
  isInline: boolean;
  // Why it can't be migrated, if it can't.
  problem: string | null;
  // Whether the file has `import` or `export`, so that it can't be CommonJS.
  isInModule: boolean;
}

interface FoundRequest {
  request: WorkerRequest;
  // Writes `new Worker(new URL(…))` where the code creates the worker.
  migrate: (editor: ConfigEditor, rule: WorkerRule | undefined) => void;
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

// The file of a request, and whether only this loader is in it. Null when the
// rules of the configuration don't apply to it.
function readRequest(text: string): { file: string; isInline: boolean; isAlone: boolean } | null {
  const [file, ...loaders] = text.split("!").reverse();
  const isInline = text.includes(LOADER);
  if (!isInline && (text.startsWith("!!") || text.startsWith("-!"))) return null;
  // `!!loader!./file` starts with empty parts.
  const [loader, ...others] = loaders.filter((part) => part && part !== "-");
  const [name, query = ""] = (loader ?? LOADER).split("?");
  const isAlone = !others.length && name === LOADER && (!query || query.startsWith("esModule="));
  return { file, isInline, isAlone };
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

// A function that creates the worker, as the loader exported.
function factory(name: string, created: string, isTypeScript: boolean): string {
  const start = name === "default" ? "export default " : "";
  const body = `{\n  return ${created};\n}`;
  if (!isTypeScript) return `${start}function ${start ? "" : name}() ${body}`;
  // TypeScript only takes `new` with a function that has this type.
  const type = created.slice("new ".length, created.indexOf("("));
  const value = `function () ${body} as unknown as new () => ${type}`;
  return start ? `${start}(${value});` : `const ${name} = ${value};`;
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

function newWorker(request: SgNode<Js>, rule: WorkerRule | undefined): string {
  const quote = request.text()[0];
  const { file } = readRequest(staticString(request) ?? "") ?? { file: "" };
  const options = rule?.constructorOptions ? `, ${rule.constructorOptions}` : "";
  const url = `new URL(${quote}${file}${quote}, import.meta.url)`;
  return `new ${rule?.constructorName ?? "Worker"}(${url}${options})`;
}

function removeDirective(editor: ConfigEditor, statement: SgNode<Js>): void {
  const comment = statement.prev();
  if (!comment?.is("comment")) return;
  if (!DIRECTIVES.some((directive) => comment.text().includes(directive))) return;
  editor.removeText({ start: rangeOf(comment).start, end: rangeOf(statement).start });
}

// How to migrate the uses of a worker. Fails when some have no equivalent.
function migrationOf(
  node: SgNode<Js>,
  binding: Binding | null,
  rootNode: SgNode<Js>,
  isTypeScript: boolean,
): FoundRequest["migrate"] {
  const parent = node.parent();
  if (parent?.is("export_statement")) {
    const name = exportedNameOf(parent);
    if (GLOBALS.includes(name)) fail(`it is exported as \`${name}\``);
    return (editor, rule) => {
      const created = newWorker(node, rule);
      const code = factory(name, created, isTypeScript);
      if (name === "default") return editor.replace(parent, code);
      const type = isTypeScript
        ? `\nexport type ${name} = ${rule?.constructorName ?? "Worker"};`
        : "";
      editor.replace(parent, `export ${code}${type}`);
    };
  }
  if (!binding) {
    // `new (require("./worker.js"))()`
    const call = parent?.parent();
    if (call?.field("function")?.is("import")) fail("it is loaded with `import()`");
    const created = call?.is("call_expression") ? newExpressionOf(call) : null;
    if (!created) return fail("the code doesn't only take the worker from it");
    return (editor, rule) => editor.replace(created, newWorker(node, rule));
  }
  const { name, statement } = binding;
  const isDeclaration = (use: SgNode<Js>): boolean =>
    use.ancestors().some((ancestor) => ancestor.id() === statement.id());
  const uses = identifiersNamed(rootNode, name).filter((use) => !isDeclaration(use));
  const isShadowed = uses.some(
    (use) => use.parent()?.is("variable_declarator") && use.parent()?.field("name")?.id() === use.id(),
  );
  if (isShadowed) fail(`\`${name}\` is declared more than once`);
  if (uses.every((use) => isType(use) || newExpressionOf(use))) {
    return (editor, rule) => {
      for (const use of uses) {
        const created = isType(use) ? null : newExpressionOf(use);
        if (created) editor.replace(created, newWorker(node, rule));
        else editor.replace(use, rule?.constructorName ?? "Worker");
      }
      removeDirective(editor, statement);
      editor.removeBindingIfUnused(binding);
    };
  }
  // The code also passes it around. The loader exported a function as well.
  const isDefaultRead = uses.some((use) => withDefault(use).id() !== use.id());
  if (isDefaultRead) fail("the code passes the worker around");
  if (GLOBALS.includes(name)) {
    fail(`the code passes the worker around with the name \`${name}\`: use another one`);
  }
  return (editor, rule) => {
    for (const use of uses.filter(isType)) {
      editor.replace(use, rule?.constructorName ?? "Worker");
    }
    removeDirective(editor, statement);
    editor.replace(statement, factory(name, newWorker(node, rule), isTypeScript));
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
    if (!text?.toLowerCase().includes("worker") || !parent) return [];
    const callee = parent.is("arguments") ? parent.parent()?.field("function") : null;
    const isImport =
      parent.is("import_statement") ||
      parent.is("export_statement") ||
      (parent.kind() as string) === "import_require_clause" ||
      callee?.is("import") ||
      callee?.text() === "require";
    if (!isImport || parent.text().startsWith("import type ")) return [];
    const read = readRequest(text);
    return read ? [{ node, read, binding: callee?.is("import") ? null : bindingOf(node) }] : [];
  });
  const isHidden = hidesGlobals(
    rootNode,
    found.flatMap(({ binding }) => binding ?? []),
  );
  return found.map(({ node, read, binding }) => {
    const { result: migrate, problem } = attempt(() => {
      if (!read.isAlone) fail("the request has options or other loaders");
      if (isHidden) fail("the file has its own `Worker`, `SharedWorker` or `URL`");
      return migrationOf(node, binding, rootNode, isTypeScript);
    });
    return {
      request: {
        text: staticString(node) ?? "",
        path: pathOf(read.file, filename),
        isInline: read.isInline,
        problem,
        isInModule,
      },
      migrate: migrate ?? (() => {}),
    };
  });
}
