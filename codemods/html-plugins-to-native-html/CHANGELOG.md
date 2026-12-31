# @webpack/html-plugins-to-native-html

## 1.1.1

### Patch Changes

- eec6ad3: Import webpack's default export when migrating `HtmlWebpackPlugin.getHooks` in ES modules. The previous `import { html } from "webpack"` failed in Node.js.

## 1.1.0

### Minor Changes

- 1358d6c: Move `html-minimizer-webpack-plugin` to `minimizer-webpack-plugin`, with the same engine and options, and replace it in `package.json`.

### Patch Changes

- 7e9b155: Fix the migration of `html-webpack-plugin` in configurations with other loaders for HTML files. `raw-loader` becomes `type: "asset/source"`, leaving the template alone, and is removed from `package.json`. The plugin stays when its template needs a loader such as `handlebars-loader`.
- 7e9b155: Fix files with characters such as `ñ` or emojis, which could end up with a duplicated comma, the wrong indentation or leftover blank lines.

## 1.0.1

### Patch Changes

- 00a7425: Stop adding a `webpackChunkName` comment to the script of a migrated template. It repeated the name of the HTML entry, which fails with `ERR_WEBPACK_TAG_CHUNK_NAME_CONFLICT` since webpack 5.113.

## 1.0.0

### Major Changes

- 5c0f0a1: Add a codemod migrating html-webpack-plugin and html-loader to webpack 5.112.0+ native HTML support and minification. Translate supported minification options, preserve existing configuration and still-used dependencies, and leave unsupported template/multi-page setups for manual migration.
  
  Apply template and dependency changes through AST workflow steps coordinated by shared state, without filesystem APIs or permissions; preserve dry-run behavior and idempotence.
