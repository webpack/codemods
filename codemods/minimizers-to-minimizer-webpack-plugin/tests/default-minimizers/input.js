const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");
const TerserPlugin = require("terser-webpack-plugin");

module.exports = [
  {
    optimization: {
      minimizer: [
        // Keep webpack's default minimizers
        `...`,
        new CssMinimizerPlugin({ minify: CssMinimizerPlugin.lightningCssMinify }),
        new HtmlMinimizerPlugin(),
      ],
    },
  },
  {
    optimization: {
      minimizer: [new TerserPlugin({ terserOptions: { mangle: false } }), new CssMinimizerPlugin(), "..."],
    },
  },
];
