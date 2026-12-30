const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = [
  {
    optimization: {
      minimizer: [
        // Keep webpack's default minimizers
        `...`,
        new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.lightningCssMinify }),
        new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser }),
      ],
    },
  },
  {
    optimization: {
      minimizer: [new MinimizerPlugin({ minimizerOptions: { mangle: false } }), new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify }), "..."],
    },
  },
];
