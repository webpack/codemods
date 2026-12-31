---
"@webpack/loaders-to-asset-modules": major
---

Add a codemod replacing `file-loader`, `url-loader` and `raw-loader` with webpack's built-in asset modules, in configurations and `package.json`. It keeps file names, folders, public paths and inlining limits, including those set with functions or held in a variable, and also covers `webpack-chain` rules and loader requests in source, Vue, Svelte and MDX files. `require("./image.png").default` becomes `require("./image.png")` when a migrated rule loads the file.
