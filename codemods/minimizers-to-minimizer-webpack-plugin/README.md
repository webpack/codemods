# @webpack/minimizers-to-minimizer-webpack-plugin

Replaces `terser-webpack-plugin`, `css-minimizer-webpack-plugin`, `html-minimizer-webpack-plugin` and `image-minimizer-webpack-plugin` with [`minimizer-webpack-plugin`](https://github.com/webpack/minimizer-webpack-plugin).

It is the new name of `terser-webpack-plugin`, with the same options and Terser still as its default, and it also includes the CSS, HTML and image minifiers. Projects keep the ones they use:

- **JavaScript:** Terser, SWC, esbuild and UglifyJS
- **CSS:** Lightning CSS, cssnano, CSSO, clean-css, esbuild and SWC
- **HTML:** html-minifier-terser, SWC and `@minify-html/node`
- **Images:** SVGO, and sharp and imagemin [in some cases](#what-is-left-untouched)

> Requires **webpack 5**. Webpack 5.108 and newer install `minimizer-webpack-plugin` instead of `terser-webpack-plugin`, so a project that used the old package without declaring it can no longer load it.

## Usage

```sh
npx codemod run @webpack/minimizers-to-minimizer-webpack-plugin
```

## Example

Before:

```js
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const TerserPlugin = require("terser-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new TerserPlugin({
        minify: TerserPlugin.swcMinify,
        terserOptions: { compress: true },
      }),
      new CssMinimizerPlugin(),
    ],
  },
};
```

After:

```js
const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({
        minify: MinimizerPlugin.swcMinify,
        minimizerOptions: { compress: true },
      }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify }),
    ],
  },
};
```

### With `"..."`

`"..."` keeps webpack's default minimizers. The codemod leaves it where it is, before or after the plugins:

```js
// Before
minimizer: ["...", new CssMinimizerPlugin()],

// After
minimizer: ["...", new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })],
```

## What it does

For `terser-webpack-plugin`:

- Changes the package name in `import`, `export … from`, `require`, `require.resolve` and `import.meta.resolve`, in any file.
- Renames the variable to `MinimizerPlugin` when it has a usual name such as `TerserPlugin`. It keeps the old name when the new one is taken, or when the file exports it.
- Renames `terserOptions`, a deprecated alias, to `minimizerOptions`.

For `css-minimizer-webpack-plugin` and `html-minimizer-webpack-plugin`:

- Adds the `test` and `minify` options when they are missing, because the new package minifies JavaScript with Terser by default.
- Renames the minify functions that have another name in the new package: `esbuildMinify` and `swcMinify` become `esbuildMinifyCss` and `swcMinifyCss` for CSS, and `swcMinify` and `swcMinifyFragment` become `swcMinifyHtml` and `swcMinifyHtmlFragment` for HTML. The other minify functions keep their names.
- Spreads options held in a variable after the new defaults, so they still take precedence. If the HTML options come from another file, check that they don't set `minify`: the new package calls it with `(input, sourceMap, options)` instead of `(input, options)`.
- Uses a single import when the file already loads the new package.

For `image-minimizer-webpack-plugin`, when it only minifies:

- Renames `minimizer` to `minify` and `concurrency` to `parallel`, and adds the plugin's default `test` when it is missing.
- Removes `loader` and `deleteOriginalAssets`, which don't apply. SVGs that webpack inlines are always minified, also with `loader: false`.

```js
// Before
new ImageMinimizerPlugin({
  minimizer: { implementation: ImageMinimizerPlugin.svgoMinify, options: { encodeOptions: { multipass: true } } },
});

// After
new MinimizerPlugin({
  test: /\.(jpe?g|png|gif|tif|webp|svg|avif|jxl)$/i,
  minify: { implementation: MinimizerPlugin.svgoMinify, options: { encodeOptions: { multipass: true } } },
});
```

In `package.json`:

- Replaces the dependencies, keeping the `^`, `~` or exact form of the version. An old package stays next to the new one when a file, a script or another field still names it.
- Adds `cssnano` and `postcss`, or `html-minifier-terser`, when the configuration uses them. The old plugins installed them, and the new one doesn't.

Run your package manager's install command afterwards.

## What is left untouched

- Files using webpack 4 options of `terser-webpack-plugin` (`cache`, `chunkFilter`, `sourceMap`, `warningsFilter`). Move them to webpack 5 first.
- Uses of `css-minimizer-webpack-plugin` with `warningsFilter` or `parcelCssMinify`, which the new package doesn't have.
- Uses of `html-minimizer-webpack-plugin` with your own minify function. The new package calls it with `(input, sourceMap, options)` instead of `(input, options)`.
- Uses of `image-minimizer-webpack-plugin` with sharp or imagemin, unless they set `loader: false`. The new package doesn't minify the PNG, JPEG and other raster images that webpack inlines, so they would grow without a warning.
- Uses of `image-minimizer-webpack-plugin` with `generator`, `severityError`, `filter`, `filename`, Squoosh, your own functions, or options held in a variable.
- Uses of these plugins in a form the codemod can't follow, such as passing the plugin to a function.
- Paths inside the packages, such as `terser-webpack-plugin/package.json`, and their names in other strings, such as `jest.mock("terser-webpack-plugin")`.

## Using webpack's own minifiers

Webpack 5.114 minifies JavaScript with its own minifier by default, but a configuration that lists this plugin keeps using the plugin. To switch, remove the plugin and move its options to `optimization.minimizeOptions.javascript`.

For CSS, run [`css-plugins-to-native-css`](../css-plugins-to-native-css) **before** this codemod. It moves cssnano setups to webpack's own CSS minifier where the options allow it, and the rest to `minimizer-webpack-plugin`.
