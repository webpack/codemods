import type { WorkerRequest } from "./requests";
import type { Pattern, WorkerRule } from "./rules";
import { type Reports, normalize } from "./state";

// Endings webpack can add to a request.
const EXTENSIONS = ["", ".js", ".ts", ".mjs", ".jsx", ".tsx"];

function matches({ source, flags }: Pattern, path: string): boolean {
  try {
    return new RegExp(source, flags).test(path);
  } catch {
    return false;
  }
}

function folderOf(filename: string): string {
  return filename.slice(0, filename.lastIndexOf("/") + 1);
}

// What to migrate, once every file has been read. The configuration and the
// imports have to change together: with the rule in place, `new Worker()` would
// load a worker that only creates another one.
export class Plan {
  private readonly reports: Reports;
  private readonly rules: WorkerRule[];
  // The rules some import matches.
  private readonly used = new Set<WorkerRule>();
  // Whether a configuration uses the loader in a way that has to stay.
  private readonly isUnknown: boolean;
  // Whether the rules of the configurations can be removed.
  readonly migratesRules: boolean;

  constructor(reports: Reports) {
    this.reports = reports;
    const all = Object.values(reports);
    this.rules = all.flatMap((report) => report.rules);
    this.isUnknown = all.some((report) => report.problem);
    let isPossible = !this.isUnknown;
    for (const [filename, { requests }] of Object.entries(reports)) {
      for (const request of requests) {
        const rules = this.rulesOf(request);
        if (!rules.length) continue;
        for (const rule of rules) this.used.add(rule);
        if (this.problemOf(request, filename)) isPossible = false;
      }
    }
    // The imports of a rule nothing matches could be out of reach.
    this.migratesRules = isPossible && this.used.size > 0 && this.used.size === this.rules.length;
  }

  // How the configuration makes a worker of the file, if it does.
  ruleOf(request: WorkerRequest): WorkerRule | undefined {
    const rules = this.rulesOf(request);
    return rules.find((rule) => rule.isInlined) ?? rules[0];
  }

  // A configuration can have a rule for development and another for production.
  private rulesOf({ path, isRelative }: WorkerRequest): WorkerRule[] {
    // An alias can stand for the first folders.
    const isInside = (folder: string): boolean =>
      `${path}/`.includes(`/${isRelative ? folder : folder.split("/").at(-1)}/`);
    return this.rules.filter(({ test, exclude, folders }) =>
      (!folders.length || folders.some(isInside)) &&
      EXTENSIONS.some(
        (extension) =>
          (!test.length || test.some((pattern) => matches(pattern, path + extension))) &&
          !exclude.some((pattern) => matches(pattern, path + extension)),
      ),
    );
  }

  migrates(request: WorkerRequest, filename: string): boolean {
    if (this.ruleOf(request)) return this.migratesRules;
    return request.isInline && !this.isUnknown && !this.problemOf(request, filename);
  }

  // Whether nothing uses the loader after migrating.
  get removesLoader(): boolean {
    if (this.isUnknown || (this.rules.length && !this.migratesRules)) return false;
    return Object.entries(this.reports).every(([filename, { requests }]) =>
      requests.every((request) => !request.isInline || this.migrates(request, filename)),
    );
  }

  // Whether something changes under the folder of a package.json.
  changesUnder(manifest: string): boolean {
    const folder = folderOf(normalize(manifest));
    return Object.entries(this.reports).some(
      ([filename, { rules, requests }]) =>
        filename.startsWith(folder) &&
        ((rules.length > 0 && this.migratesRules) ||
          requests.some((request) => this.migrates(request, filename))),
    );
  }

  // What keeps the loader because of the file.
  problemsIn(filename: string): string[] {
    const report = this.reports[normalize(filename)];
    if (!report) return [];
    const problems = report.requests.flatMap((request) => {
      const problem = this.ruleOf(request) || request.isInline ? this.problemOf(request, filename) : null;
      return problem ? [`"${request.text}": ${problem}`] : [];
    });
    if (report.problem) problems.push(report.problem);
    // It could be for files out of reach.
    if (report.rules.some((rule) => !this.used.has(rule))) {
      problems.push("no import in the project matches the rule");
    }
    return problems;
  }

  private problemOf(request: WorkerRequest, filename: string): string | null {
    if (request.problem) return request.problem;
    if (new Set(this.rulesOf(request).map((rule) => rule.constructorName)).size > 1) {
      return "it is a `Worker` for a rule and a `SharedWorker` for another";
    }
    if (request.isInModule) return null;
    const path = normalize(filename);
    const [manifest] = Object.entries(this.reports)
      .filter(([name, report]) => report.isCommonJs !== null && path.startsWith(folderOf(name)))
      .sort(([left], [right]) => right.length - left.length);
    // webpack doesn't take `import.meta` in files that can only be CommonJS.
    const isCommonJs = path.endsWith(".cjs") || path.endsWith(".cts") || manifest?.[1].isCommonJs;
    return isCommonJs ? "webpack doesn't accept `import.meta` in CommonJS files" : null;
  }
}
