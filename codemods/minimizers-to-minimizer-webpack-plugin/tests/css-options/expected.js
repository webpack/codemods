const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({
        test: /\.css(\?.*)?$/i,
        minify: MinimizerPlugin.cssnanoMinify,
        parallel: 4,
        minimizerOptions: {
          preset: ["default", { discardComments: { removeAll: true } }],
        },
      }),
      new MinimizerPlugin({ minify: MinimizerPlugin.cssnanoMinify, test: /\.foo\.css$/i }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify }),
    ],
  },
};
