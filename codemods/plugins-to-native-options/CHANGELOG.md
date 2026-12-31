# @webpack/plugins-to-native-options

## 1.0.1

### Patch Changes

- 7e9b155: Fix files with characters such as `ñ` or emojis, which could end up with a duplicated comma, the wrong indentation or leftover blank lines.

## 1.0.0

### Major Changes

- ccba2bd: Add a codemod replacing the plugins and loaders that webpack 5.112.0+ covers with built-in options. It runs `@webpack/css-plugins-to-native-css` and `@webpack/html-plugins-to-native-html`, and migrates three more plugins: `webpack-node-externals` becomes `externalsPresets.nodeModules`, `tsconfig-paths-webpack-plugin` becomes `resolve.tsconfig`, and `copy-webpack-plugin` becomes `output.copy`. It also updates webpack 5 in `package.json` to the latest version. Configurations without an exact equivalent are left untouched, and those three packages are removed from `package.json` once nothing uses them.
