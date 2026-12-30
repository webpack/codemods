---
"@webpack/minimizers-to-minimizer-webpack-plugin": major
---

Add a codemod replacing `terser-webpack-plugin`, `css-minimizer-webpack-plugin` and `html-minimizer-webpack-plugin` with `minimizer-webpack-plugin`, in configurations and `package.json`. Projects keep their minifiers (Terser, SWC, esbuild, UglifyJS, cssnano, Lightning CSS, CSSO, clean-css, html-minifier-terser, `@minify-html/node`) and their options, and the deprecated `terserOptions` becomes `minimizerOptions`.
