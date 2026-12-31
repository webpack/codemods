# @webpack/css-plugins-to-native-css

## 1.1.0

### Minor Changes

- 1358d6c: Move `css-minimizer-webpack-plugin` configurations without a native equivalent, such as Lightning CSS, to `minimizer-webpack-plugin` instead of leaving them untouched. Update `package.json` accordingly: the old plugin is removed, or replaced with the packages the configuration needs, unless something still names it.

### Patch Changes

- 7e9b155: Fix files with characters such as `ñ` or emojis, which could end up with a duplicated comma, the wrong indentation or leftover blank lines.

## 1.0.1

### Patch Changes

- ca16efc: Migrate supported css-minimizer-webpack-plugin options from cssnano's default preset to webpack's native CSS minifier. Preserve the build's minimize switch, other asset types, custom minimizers, and compatible native settings; retain unsupported or conflicting configurations for manual migration.

## 1.0.0

### Major Changes

- 5eb74e5: Add codemod migrating mini-css-extract-plugin and style-loader/css-loader setups to webpack's native CSS support.
