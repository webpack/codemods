---
"@webpack/plugins-to-native-options": major
---

Add a codemod replacing plugins that webpack 5.110.0+ covers with built-in options: `webpack-node-externals` becomes `externalsPresets.nodeModules` and `tsconfig-paths-webpack-plugin` becomes `resolve.tsconfig`. Configurations without an exact equivalent are left untouched, and each package is removed from `package.json` once nothing uses it.
