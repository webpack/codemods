---
"@webpack/plugins-to-native-options": major
---

Add a codemod replacing the plugins and loaders that webpack 5.112.0+ covers with built-in options. It runs `@webpack/css-plugins-to-native-css` and `@webpack/html-plugins-to-native-html`, and migrates three more plugins: `webpack-node-externals` becomes `externalsPresets.nodeModules`, `tsconfig-paths-webpack-plugin` becomes `resolve.tsconfig`, and `copy-webpack-plugin` becomes `output.copy`. Configurations without an exact equivalent are left untouched, and those three packages are removed from `package.json` once nothing uses them.
