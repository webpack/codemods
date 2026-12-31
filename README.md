<div align="center">
  <a href="https://github.com/webpack/webpack">
    <img width="200" height="200" src="https://webpack.js.org/assets/icon-square-big.svg">
  </a>
</div>

# webpack codemods

A collection of codemods to automatically upgrade webpack configurations and APIs to newer versions.

## Usage

Run a codemod on your project with the [Codemod CLI](https://docs.codemod.com/cli):

```sh
npx codemod run @webpack/<codemod-name>
```

## Codemods

| Codemod                                                                        | Description                                                                                                    |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| [`css-plugins-to-native-css`](codemods/css-plugins-to-native-css)               | Migrate `mini-css-extract-plugin`, `style-loader`/`css-loader` rules, and supported `css-minimizer-webpack-plugin` options to webpack's native CSS support and minification. |
| [`html-plugins-to-native-html`](codemods/html-plugins-to-native-html)           | Migrate `html-webpack-plugin` and `html-loader` to native HTML support and minification.                 |
| [`plugins-to-native-options`](codemods/plugins-to-native-options/)             | Run the CSS, HTML, asset modules and minimizers codemods, and replace `webpack-node-externals`, `tsconfig-paths-webpack-plugin`, `copy-webpack-plugin`, `clean-webpack-plugin` and `webpack-manifest-plugin` with built-in features. |
| [`minimizers-to-minimizer-webpack-plugin`](codemods/minimizers-to-minimizer-webpack-plugin/) | Replace `terser-webpack-plugin`, `css-minimizer-webpack-plugin`, `html-minimizer-webpack-plugin` and `image-minimizer-webpack-plugin` with `minimizer-webpack-plugin`, keeping the minifiers in use. |
| [`loaders-to-asset-modules`](codemods/loaders-to-asset-modules/) | Replace `file-loader`, `url-loader` and `raw-loader` with webpack's built-in asset modules. |
| [`worker-loader-to-new-worker`](codemods/worker-loader-to-new-worker/) | Replace `worker-loader` with `new Worker(new URL(...))`, which webpack supports natively. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add a new codemod or improve an existing one.

## License

[MIT](LICENSE)
