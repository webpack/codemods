# @webpack/loaders-to-asset-modules

Replaces `file-loader`, `url-loader` and `raw-loader` with webpack's built-in [asset modules](https://webpack.js.org/guides/asset-modules/), and removes the loaders from `package.json`.

> Requires **webpack 5**. Some of the options it writes only exist in recent versions, so it also updates `webpack` in `package.json` when it is on an older 5.x.

## Usage

```sh
npx codemod run @webpack/loaders-to-asset-modules
```

## Example

Before:

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.(png|jpe?g|gif)$/i,
        use: [
          {
            loader: "url-loader",
            options: { limit: 8192, name: "images/[name].[hash:8].[ext]" },
          },
        ],
      },
      {
        test: /\.woff2?$/,
        loader: "file-loader",
        options: { name: "[name].[ext]", outputPath: "fonts/" },
      },
      { test: /\.txt$/, use: "raw-loader" },
    ],
  },
};
```

After:

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.(png|jpe?g|gif)$/i,
        type: "asset",
        parser: { dataUrlCondition: { maxSize: 8192 } },
        generator: { filename: "images/[name].[hash:8][ext]" },
      },
      {
        test: /\.woff2?$/,
        type: "asset/resource",
        generator: { filename: "fonts/[name][ext]" },
      },
      { test: /\.txt$/, type: "asset/source" },
    ],
  },
};
```

## What it does

| Loader                                 | Asset module                                       |
| -------------------------------------- | -------------------------------------------------- |
| `file-loader`                          | `asset/resource`                                   |
| `url-loader` without a limit           | `asset/inline`                                     |
| `url-loader` with a numeric `limit`    | `asset`, with `parser.dataUrlCondition.maxSize`    |
| `url-loader` with `limit: false`       | `asset/resource`                                   |
| `raw-loader`                           | `asset/source`                                     |

| Option                          | Becomes                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------- |
| `name`                          | `generator.filename`, with `.[ext]` written as `[ext]`                        |
| `outputPath`                    | Part of `generator.filename`, or `generator.outputPath` next to `publicPath` |
| `publicPath`                    | `generator.publicPath`, with the final slash the loader added                 |
| `emitFile`                      | `generator.emit`                                                             |
| `mimetype`, `encoding: false`, `generator` | `generator.dataUrl`                                               |
| `esModule`                      | Removed                                                                      |

It also:

- Follows options, loader names and whole `use` entries held in a `const`, and removes the variable when nothing else uses it.
- Reads options written in the request, such as `url-loader?limit=8192`.
- Turns a `limit` that isn't a number into one: `isProd ? 8192 : false` becomes `isProd ? 8192 : -1`, and `process.env.LIMIT || 8192` is wrapped in `Number()`.
- Keeps the loaders that run before the replaced one, such as `image-webpack-loader`.
- Removes `type: "javascript/auto"`, which was needed to use these loaders with webpack 5.
- Removes a loader from `package.json` only when no file, script or other field still names it.

Run your package manager's install command afterwards.

### Functions and placeholders

webpack calls functions with other arguments, so the codemod wraps them:

```js
// Before
options: { name: (file) => (file.includes("icons") ? "icons/[name].[ext]" : "[name].[ext]") }

// After
generator: {
  filename: ({ module }) =>
    ((file) => (file.includes("icons") ? "icons/[name][ext]" : "[name][ext]"))(module.nameForCondition()),
}
```

`[folder]` and the groups of `regExp` don't exist in webpack, so they become a function as well. Hash digests stay (`[md5:hash:base64:8]` becomes `[hash:base64:8]`), but webpack uses `output.hashFunction` instead of the type written there.

### `webpack-chain`

Rules written with `webpack-chain`, as in Vue CLI's `chainWebpack`, get `.set("type", …)`, `.set("parser", …)` and `.set("generator", …)` instead of `.use(…).loader(…).options(…)`.

### Requests in source files

```js
// Before
import text from "!!raw-loader!./file.txt";
import image from "!!url-loader!./image.png";
import file from "!!file-loader!./file.pdf";

// After
import text from "raw.webpack[asset/source]!=!!!./file.txt";
import image from "./image.png.webpack[asset/inline]!=!!!./image.png";
import file from "./file.pdf.webpack[asset/resource]!=!!!./file.pdf";
```

The new requests ignore your rules, as those with `!!` did. If no rule matches the file, you can write `import text from "./file.txt" with { type: "text" }` instead. In TypeScript, `declare module "!!raw-loader!*"` changes in the same way. Requests without the `!!` also ignore the rules after the codemod.

The scripts of `.vue` and `.svelte` files and the imports of `.md` and `.mdx` files change as well.

### `require()` calls

The loaders exported an ES module by default, and asset modules export the value itself, so `.default` would be `undefined`:

```js
// Before
const logo = require("./logo.png").default;

// After
const logo = require("./logo.png");
```

The codemod removes `.default` when a rule it migrated matches the file and no other rule could, looking at the rules of every configuration in the run.

### HTML pages

webpack can't build a page from a file that a rule makes an asset. When the configuration has `html-webpack-plugin` or native HTML, `raw-loader` rules that match a page exclude it:

```js
{ test: /\.html$/, exclude: /[\\/]src[\\/]index\.html$/, type: "asset/source" }
```

To move the plugin to native HTML as well, run [`html-plugins-to-native-html`](../html-plugins-to-native-html).

## Check after running it

- **`require("./image.png").default` can still be there** when the codemod couldn't tell which rule loads the file, such as an `.svg` that `@svgr/webpack` also handles, or when the module is used both with and without `.default`. It is `undefined` if the file is now an asset, so search for the remaining calls. `import image from "./image.png"` keeps working.
- `html-webpack-plugin` runs its own template engine on a template that no longer goes through `raw-loader`, so `<%= … %>` in it is evaluated instead of left as text.
- Requests in the `<template>` of `.vue` files, in the markup of `.svelte` files and in the JSX of `.mdx` files don't change. Their loader stays in `package.json`, but `.default` in them needs the same check as above.
- A file imported both normally and with a converted `!!url-loader!` or `!!file-loader!` request is a single module for webpack when both have the same type, so it can take the file name or the `dataUrl` of the rule.
- Files without a `name` option get a shorter hash (20 characters instead of 32), so their URLs change once. So do names with a hash type or a digest such as `base62`.
- Files without an extension no longer get `.bin`, and can't be inlined without a `mimetype`.
- `[path]` can point outside the output folder for files outside webpack's `context`. The loaders replaced `..` with `_`.
- `[folder]` is empty in the loaders for files directly in webpack's `context`, and the name of that folder after the codemod.

## What is left untouched

- Rules where another loader runs after the asset loader, such as `["@svgr/webpack", "url-loader"]`.
- `file-loader` and `url-loader` rules that can match `.html` or `.ejs` files in a configuration with HTML pages, and `raw-loader` rules when the path of the template can't be read, as in `template: paths.appHtml`. If the pages are configured in another file, exclude them from the migrated rule.
- `[emoji]`, `postTransformPublicPath`, `mimetype: false`, encodings other than base64, and other fallback loaders, such as `responsive-loader`.
- `outputPath` functions that look inside the name, because webpack passes it before filling in the placeholders, and `publicPath` functions that add something after it.
- `generator` functions that use the MIME type when the `mimetype` option isn't set.
- A `limit` that may not be a number in a way the codemod can't see, such as `getLimit()`.
- Options and `use` entries that come from another file, or from a variable the file changes.
- `webpack-chain` rules that use `.tap()`, don't have `.test()` in the same chain, can match `.html` files, or add loaders in several places.
- `raw-loader` requests with a variable path, or whose module is used both with and without `.default`, and `template: "!!raw-loader!./index.html"` in `html-webpack-plugin`, which `html-plugins-to-native-html` does replace.
- `url-loader` and `file-loader` requests with options, such as `!!url-loader?limit=10!`, and all of them in TypeScript, where one `declare module` can't cover the new form. Those with `!!` keep working. Those starting with `-!`, or without a prefix, don't work on files that also match a migrated rule: change them to `!!`.
