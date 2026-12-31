# @webpack/plugins-to-native-options

## 1.1.0

### Minor Changes

- 25ae61f: Run `@webpack/loaders-to-asset-modules` and `@webpack/minimizers-to-minimizer-webpack-plugin` as well, after the CSS and HTML codemods.
- 25ae61f: Replace `clean-webpack-plugin` with `output.clean`, and remove it from `package.json`. Excluded patterns become `keep`, and conditional calls and the options from before version 2 are migrated too.
- 4e8998c: Replace `webpack-manifest-plugin` with webpack's own `ManifestPlugin`, and remove it from `package.json`. The manifest is still a flat list of names and files, and functions such as `generate` and `filter` keep working. Images and other assets are now named by their path in the sources.

## 1.0.1

### Patch Changes

- 7e9b155: Fix files with characters such as `ñ` or emojis, which could end up with a duplicated comma, the wrong indentation or leftover blank lines.

## 1.0.0

### Major Changes

- ccba2bd: Add a codemod replacing the plugins and loaders that webpack 5.112.0+ covers with built-in options. It runs `@webpack/css-plugins-to-native-css` and `@webpack/html-plugins-to-native-html`, and migrates three more plugins: `webpack-node-externals` becomes `externalsPresets.nodeModules`, `tsconfig-paths-webpack-plugin` becomes `resolve.tsconfig`, and `copy-webpack-plugin` becomes `output.copy`. It also updates webpack 5 in `package.json` to the latest version. Configurations without an exact equivalent are left untouched, and those three packages are removed from `package.json` once nothing uses them.
