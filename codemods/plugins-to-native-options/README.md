# @webpack/plugins-to-native-options

Replaces the plugins and loaders that webpack now covers with its built-in options and plugins. One command migrates all of these:

| Package                                                                                    | Replacement                    | Migrated by |
| ------------------------------------------------------------------------------------------ | ------------------------------ | ----------- |
| `mini-css-extract-plugin`, `style-loader`, `css-loader`, `css-minimizer-webpack-plugin`    | Native CSS                     | [`@webpack/css-plugins-to-native-css`](../css-plugins-to-native-css) |
| `html-webpack-plugin`, `html-loader` and companion plugins                                 | Native HTML                    | [`@webpack/html-plugins-to-native-html`](../html-plugins-to-native-html) |
| `file-loader`, `url-loader`, `raw-loader`                                                  | Asset modules                  | [`@webpack/loaders-to-asset-modules`](../loaders-to-asset-modules) |
| `terser-webpack-plugin` and the other minimizer plugins                                    | `minimizer-webpack-plugin`     | [`@webpack/minimizers-to-minimizer-webpack-plugin`](../minimizers-to-minimizer-webpack-plugin) |
| `webpack-node-externals`                                                                   | `externalsPresets.nodeModules` | This codemod |
| `tsconfig-paths-webpack-plugin`                                                            | `resolve.tsconfig`             | This codemod |
| `copy-webpack-plugin`                                                                      | `output.copy`                  | This codemod |
| `clean-webpack-plugin`                                                                     | `output.clean`                 | This codemod |
| `webpack-manifest-plugin`                                                                  | `webpack.ManifestPlugin`       | This codemod |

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

## The other codemods

The CSS, HTML, asset modules and minimizers codemods run first, in that order, as steps of this workflow and in their latest published version. Their READMEs describe what they migrate and what to review. To run only one of those migrations, use that codemod on its own.

The asset modules step also changes your source files, not only the configuration: loader requests such as `!!raw-loader!./file.txt`, and `require("./image.png").default`.

The CSS step removes `mini-css-extract-plugin`, `style-loader` and `css-loader` from every `package.json`, even when something else still uses them. Check that before committing if you use Storybook or similar tools.

## What it does

This section covers the five plugins this codemod migrates itself.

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

### `clean-webpack-plugin`

```js
// Before
plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", "!static/**"] })],

// After
output: { clean: { keep: "static/" } },
```

| Option                                                        | Migration                                                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| No options                                                    | `clean: true`                                                                              |
| `cleanOnceBeforeBuildPatterns` that removes everything        | `clean: true`, with the patterns starting with `!` as `keep`                               |
| `dry: true`                                                   | `clean: { dry: true }`                                                                     |
| `dangerouslyAllowCleanPatternsOutsideProject: true`           | Dropped, or `dry: true` when `dry` isn't set, which is what the plugin does                |
| `cleanStaleWebpackAssets`, `protectWebpackAssets`, `verbose`  | Dropped                                                                                    |

Conditional calls are migrated too: `isProd && new CleanWebpackPlugin()` becomes `clean: Boolean(isProd)`. So is the form before version 2, `new CleanWebpackPlugin(["dist"], { exclude: ["dll"] })`, when the path is the configuration's `output.path`.

Review these differences after migrating:

- webpack never removes files or folders whose name starts with a dot.
- webpack keeps everything a pattern excludes. The plugin still removed some of it together with its folder, for example with `!a/b/**` or `!static/**/*`.
- With `webpack-dev-server`, webpack cleans the output in memory. The plugin emptied the folder on disk.
- In watch mode, webpack removes the assets a rebuild no longer emits, even if the plugin had `cleanStaleWebpackAssets: false`.

Left untouched:

- `cleanOnceBeforeBuildPatterns` that only removes some files, such as `["js/*"]`, is empty, or excludes files with other globs, such as `!{a,b}/**`.
- `cleanAfterEveryBuildPatterns` that removes files.
- Options that aren't literal.
- Several instances in the same `plugins`.
- Configurations that already set `output.clean`, or where object spread could bring its own `output`.

### `webpack-manifest-plugin`

webpack's own `ManifestPlugin` writes a different file: `{ "assets": { "main.js": { "file": "/main.js" } }, "entrypoints": … }` instead of `{ "main.js": "/main.js" }`. The codemod adds a short `serialize` function, so that whatever reads the manifest keeps working:

```js
// Before
plugins: [new WebpackManifestPlugin({ fileName: "assets.json" })],

// After
plugins: [
  new ManifestPlugin({
    filename: "assets.json",
    prefix: "", // only without an `output.publicPath`
    // Review: images and other assets are now named by their path in the sources
    serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
  }),
],
```

If nothing depends on that format, remove `serialize`.

| Option                                                          | Migration                                                                     |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `fileName`                                                      | `filename`                                                                    |
| `publicPath`                                                    | `prefix`                                                                      |
| `basePath`, `seed`                                              | Applied in `serialize`                                                        |
| `filter`, `map`, `sort`, `generate`, `serialize`                | Kept as they are, and called in `serialize`                                   |
| `removeKeyHash`                                                 | Dropped: webpack removes the hashes it knows                                  |
| `useEntryKeys`, `useLegacyEmit`, `writeToFileEmit` set to `false` | Dropped                                                                     |

Entries, their CSS and named chunks keep their name in the manifest. Review these differences after migrating:

- Images, fonts and copied files are named by their path in the sources: `img/logo.png` becomes `src/img/logo.png`. Update the code that looks them up.
- Source maps in a folder keep it in their name, and chunks without a name lose it: `js/480.js` becomes `480.js`.
- Without a `publicPath`, the files start with a slash (`/main.js` instead of `main.js`) when the configuration is merged with another, uses object spread or has no `entry`. Otherwise the codemod adds `prefix: ""` to avoid it.
- A `publicPath` that isn't a string has to end with a slash. The plugin added it.
- Files that other plugins add at the end of the build, such as the compressed ones of `compression-webpack-plugin`, aren't in the manifest.

Left untouched, together with the other calls in the file:

- `generate` with the `entrypoints` argument, when the codemod can't read the public path. Set the plugin's `publicPath` option and run it again.
- Functions that use `isInitial`, `isChunk`, `isAsset`, `isModuleAsset` or `chunk`, or that pass the file to a function defined elsewhere.
- `getCompilerHooks`, `useEntryKeys: true`, `writeToFileEmit: true`, `useLegacyEmit: true`, `removeKeyHash: false`, `transformExtensions` and `assetHookStage`.
- A `seed` held in a variable, which several compilers can share.
- A `fileName` outside the output folder.
