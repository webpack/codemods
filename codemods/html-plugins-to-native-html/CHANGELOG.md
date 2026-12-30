# @webpack/html-plugins-to-native-html

## 1.0.1

### Patch Changes

- 00a7425: Stop adding a `webpackChunkName` comment to the script of a migrated template. It repeated the name of the HTML entry, which fails with `ERR_WEBPACK_TAG_CHUNK_NAME_CONFLICT` since webpack 5.113.

## 1.0.0

### Major Changes

- 5c0f0a1: Add a codemod migrating html-webpack-plugin and html-loader to webpack 5.112.0+ native HTML support and minification. Translate supported minification options, preserve existing configuration and still-used dependencies, and leave unsupported template/multi-page setups for manual migration.
  
  Apply template and dependency changes through AST workflow steps coordinated by shared state, without filesystem APIs or permissions; preserve dry-run behavior and idempotence.
