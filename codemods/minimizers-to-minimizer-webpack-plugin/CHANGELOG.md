# @webpack/minimizers-to-minimizer-webpack-plugin

## 1.0.0

### Major Changes

- 1358d6c: Add a codemod replacing `terser-webpack-plugin`, `css-minimizer-webpack-plugin`, `html-minimizer-webpack-plugin` and `image-minimizer-webpack-plugin` with `minimizer-webpack-plugin`, in configurations and `package.json`. Projects keep their minifiers (Terser, SWC, esbuild, UglifyJS, cssnano, Lightning CSS, CSSO, clean-css, html-minifier-terser, `@minify-html/node`, SVGO, sharp, imagemin) and their options, and the deprecated `terserOptions` becomes `minimizerOptions`.
