# @webpack/plugins-to-native-options

Replaces the plugins and loaders that webpack now covers with its built-in options. One command migrates all of these:

| Package                                                                                    | Replacement                    | Migrated by |
| ------------------------------------------------------------------------------------------ | ------------------------------ | ----------- |
| `mini-css-extract-plugin`, `style-loader`, `css-loader`, `css-minimizer-webpack-plugin`    | Native CSS                     | [`@webpack/css-plugins-to-native-css`](../css-plugins-to-native-css) |
| `html-webpack-plugin`, `html-loader` and companion plugins                                 | Native HTML                    | [`@webpack/html-plugins-to-native-html`](../html-plugins-to-native-html) |
| `webpack-node-externals`                                                                   | `externalsPresets.nodeModules` | This codemod |
| `tsconfig-paths-webpack-plugin`                                                            | `resolve.tsconfig`             | This codemod |
| `copy-webpack-plugin`                                                                      | `output.copy`                  | This codemod |

> Requires **webpack >= 5.112.0**, because of the native HTML migration. The codemod updates webpack 5 in `package.json` for you.

## Usage

```sh
npx codemod run @webpack/plugins-to-native-options
```

## Example

Before:

```js
const path = require("path");
const nodeExternals = require("webpack-node-externals");
const TsconfigPathsPlugin = require("tsconfig-paths-webpack-plugin");

module.exports = {
  target: "node",
  externals: [nodeExternals({ allowlist: [/^@acme\//] })],
  resolve: {
    extensions: [".ts", ".js"],
    plugins: [
      new TsconfigPathsPlugin({ configFile: path.resolve(__dirname, "tsconfig.build.json") }),
    ],
  },
};
```

After:

```js
const path = require("path");

module.exports = {
  target: "node",
  externalsPresets: { nodeModules: { allowlist: [/^@acme\//] } },
  resolve: {
    extensions: [".ts", ".js"],
    tsconfig: path.resolve(__dirname, "tsconfig.build.json"),
  },
};
```

## CSS and HTML

The CSS and HTML codemods run first, as steps of this workflow, in their latest published version. Their READMEs describe what they migrate and what to review. To migrate only CSS or only HTML, run that codemod on its own.

The CSS step removes `mini-css-extract-plugin`, `style-loader` and `css-loader` from every `package.json`, even when something else still uses them. Check that before committing if you use Storybook or similar tools.

## What it does

This section covers the three plugins this codemod migrates itself.

- Replaces the plugin call and keeps any other `externals` entry or resolver plugin.
- Removes the `require`/`import` once it is unused.
- Updates `webpack` to 5.114.5 in `dependencies` and `devDependencies`, keeping the `^`, `~` or exact form. Run your package manager's install command afterwards. Webpack 4 and other forms, such as `>=5`, `latest`, `workspace:` or `catalog:`, are left for you to update.
- Removes a replaced package from `dependencies` and `devDependencies` when no string in the source files under that `package.json`, and no other field in it, names the package any more.

Each migration is independent: when one plugin in a configuration can't be migrated, the others still are.

### `webpack-node-externals`

| Option                               | Migration                                                                               |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| `allowlist` (`whitelist` before v2)  | Kept as `nodeModules.allowlist`; a single entry is wrapped in an array                  |
| `importType: "commonjs"`             | Dropped, unless the configuration sets `output.module` or `experiments.outputModule`    |
| `modulesDir`, `additionalModuleDirs` | Dropped with a `Review:` comment: webpack resolves each request instead of listing folders |
| `binaryDirs`                         | Dropped                                                                                 |

Review these differences after migrating:

- With `output.module`, packages loaded with `import` stay `import`s in the output instead of becoming `require()` calls.
- CSS and other assets imported from a package are bundled, because Node.js can't load them.
- A package that webpack can't resolve is no longer externalized, so the build reports it as missing.

Left untouched:

- `modulesFromFile`, `includeAbsolutePaths` and any other `importType`.
- Options that aren't literal, including an `allowlist` held in a variable.
- Conditional calls such as `isServer && nodeExternals()`.
- Several calls with different allowlists.
- Configurations that use object spread, or that already set `externalsPresets.nodeModules`.

### `tsconfig-paths-webpack-plugin`

| Option                                                       | Migration                                                                |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| No options                                                   | `resolve.tsconfig: true`                                                 |
| `configFile` with an absolute path                           | `resolve.tsconfig: <path>`                                               |
| `extensions`, `mainFields`                                   | Dropped: webpack uses `resolve.extensions` and `resolve.mainFields`      |
| `silent`, `logLevel`, `logInfoToStdOut`, `colors`            | Dropped: they only configure the plugin's own logging                    |

An absolute path is one the codemod can recognize, such as `path.resolve(...)`, `path.join(__dirname, ...)`, `` `${__dirname}/...` `` or `require.resolve(...)`.

Left untouched:

- A relative `configFile`: webpack resolves it from the importing file, not from the working directory. Make it absolute and run the codemod again.
- `references`, `baseUrl` and `context`.
- Several instances in the same `resolve.plugins`.
- `resolve` objects that use object spread or already set `tsconfig`.
- Instances outside `resolve.plugins`.

### `copy-webpack-plugin`

```js
// Before
plugins: [
  new CopyPlugin({
    patterns: [{ from: "public" }, { from: "src/**/*.json" }, { from: "logo.svg", to: "images/logo.svg" }],
  }),
],

// After
output: {
  copy: [
    { from: "public" },
    { from: "src/**/*.json", context: ".", globOptions: { dot: false } },
    { from: "logo.svg", filename: "images/logo.svg" },
  ],
},
```

| Option                        | Migration                                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `from` with a glob            | Gets `context: "."` and `globOptions.dot: false`, which keep the copied names and skip dotfiles as before    |
| `to`                          | Kept for a folder; a file name or a template such as `[path][name][ext]` becomes `filename`                 |
| `to` with an absolute path    | Made relative, when it is inside a literal `output.path`                                                    |
| `context`                     | Kept for a glob, moved into `from` otherwise                                                                |
| `globOptions`                 | `ignore` and `dot` are kept, and `caseSensitiveMatch` becomes `caseSensitive`                               |
| `transform`                   | Gets `cache: false` unless it sets `cache`: webpack caches the result by default, the plugin doesn't        |
| `info`                        | Kept when it is an object                                                                                   |
| `noErrorOnMissing: true`      | Dropped with a `Review:` comment                                                                            |
| `toType`, `force: false`, `options.concurrency` | Dropped                                                                                   |

Review these differences after migrating:

- A pattern that matches no file is a warning. It was an error, or nothing with `noErrorOnMissing: true`.
- When two patterns copy to the same name, the last one wins instead of the first one.
- Copying over a file that the build itself emitted is an error. The plugin skipped the copy.

Left untouched, together with the other patterns of the same call:

- `filter`, `transformAll`, `priority`, `force: true`, and functions in `to` or `info`.
- A `from`, `to` or `transform` held in a variable: the codemod can't tell a folder from a glob, or a function from an object.
- Globs that webpack reads differently: `@(a|b)`, or a last segment that may match a folder, such as `src/{a,b}`.
- Other `globOptions`, such as `deep` or `gitignore`.
- Conditional calls and several instances in the same `plugins`.
- Configurations where object spread could bring its own `output` or `plugins`.
