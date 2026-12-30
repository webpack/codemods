# @webpack/loaders-to-asset-modules

Replaces `file-loader`, `url-loader` and `raw-loader` with webpack's built-in [asset modules](https://webpack.js.org/guides/asset-modules/), and removes the loaders from `package.json`.

> Requires **webpack 5**. Rules with `emitFile` or with both `outputPath` and `publicPath` use generator options added in later 5.x releases, so update to the latest webpack 5 first.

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

| Option                        | Becomes                                                                  |
| ----------------------------- | ------------------------------------------------------------------------ |
| `name`                        | `generator.filename`, with `.[ext]` written as `[ext]`                    |
| `outputPath`                  | Part of `generator.filename`, or `generator.outputPath` next to `publicPath` |
| `publicPath`                  | `generator.publicPath`, with the final slash the loader added             |
| `emitFile`                    | `generator.emit`                                                         |
| `mimetype`, `encoding: false` | `generator.dataUrl`                                                      |
| `esModule`                    | Removed                                                                  |

It also:

- Reads options written in the request, such as `url-loader?limit=8192`.
- Keeps the loaders that run before the replaced one, such as `image-webpack-loader`.
- Removes `type: "javascript/auto"`, which was needed to use these loaders with webpack 5.
- Removes a loader from `package.json` only when no file, script or other field still names it.

Run your package manager's install command afterwards.

## Check after running it

- **`require("./image.png").default` becomes `undefined`.** The loaders exported an ES module by default, and asset modules export the value itself. Search your source files for these calls and remove `.default`. `import image from "./image.png"` keeps working.
- Files without a `name` option get a shorter hash (20 characters instead of 32), so their URLs change once.
- Files without an extension no longer get `.bin`, and can't be inlined without a `mimetype`.
- `[path]` can point outside the output folder for files outside webpack's `context`. The loaders replaced `..` with `_`.

## What is left untouched

- Requests in source files, such as `!!raw-loader!./file.txt`. They keep working and the loader stays in `package.json`. Those starting with `-!`, or without a prefix, don't work on files that also match a migrated rule: change them to `!!`.
- Rules that can match `.html` or `.ejs` files in a configuration using `html-webpack-plugin`, which can't read its template as an asset. If the plugin is in another file, restore the loader for the template.
- Rules where another loader runs after the asset loader, such as `["@svgr/webpack", "url-loader"]`.
- Names with a function, `[folder]`, `[emoji]`, `regExp` groups, or a hash type or digest such as `[md5:hash:base64:8]`.
- `outputPath` and `publicPath` functions, `postTransformPublicPath`, the `generator` option, `mimetype: false`, other encodings and other fallback loaders.
- A `limit` that may not be a number, because webpack only accepts numbers.
- Options held in a variable or containing a spread.
- `webpack-chain` configurations, such as `chainWebpack` in Vue CLI.
