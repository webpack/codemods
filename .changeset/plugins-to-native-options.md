---
"@webpack/plugins-to-native-options": major
---

Add a codemod replacing the plugins and loaders that webpack 5.112.0+ covers with built-in options. It runs `@webpack/css-plugins-to-native-css` and `@webpack/html-plugins-to-native-html`, and migrates two more plugins: `webpack-node-externals` becomes `externalsPresets.nodeModules` and `tsconfig-paths-webpack-plugin` becomes `resolve.tsconfig`. Configurations without an exact equivalent are left untouched, and those two packages are removed from `package.json` once nothing uses them.
