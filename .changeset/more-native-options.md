---
"@webpack/plugins-to-native-options": minor
---

Replace `clean-webpack-plugin` with `output.clean`, and remove it from `package.json`. Excluded patterns become `keep`, and conditional calls and the options from before version 2 are migrated too.

Run `@webpack/loaders-to-asset-modules` and `@webpack/minimizers-to-minimizer-webpack-plugin` as well, after the CSS and HTML codemods.
