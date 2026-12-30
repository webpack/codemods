# @webpack/plugins-to-native-options

Replaces the plugins and loaders that webpack now covers with its built-in options. One command migrates all of these:

| Package                                                                                    | Replacement                    | Migrated by |
| ------------------------------------------------------------------------------------------ | ------------------------------ | ----------- |
| `mini-css-extract-plugin`, `style-loader`, `css-loader`, `css-minimizer-webpack-plugin`    | Native CSS                     | [`@webpack/css-plugins-to-native-css`](../css-plugins-to-native-css) |
| `html-webpack-plugin`, `html-loader` and companion plugins                                 | Native HTML                    | [`@webpack/html-plugins-to-native-html`](../html-plugins-to-native-html) |
| `webpack-node-externals`                                                                   | `externalsPresets.nodeModules` | This codemod |
| `tsconfig-paths-webpack-plugin`                                                            | `resolve.tsconfig`             | This codemod |

> Requires **webpack >= 5.112.0**, because of the native HTML migration.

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

This section covers the two plugins this codemod migrates itself.

- Replaces the plugin call and keeps any other `externals` entry or resolver plugin.
- Removes the `require`/`import` once it is unused.
- Removes a replaced package from `dependencies` and `devDependencies` when no string in the source files under that `package.json`, and no other field in it, names the package any more.

Each migration is independent: when one plugin in a configuration can't be migrated, the other one still is.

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
