const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({ minify: MinimizerPlugin.swcMinify, minimizerOptions: { compress: true } }),
      new MinimizerPlugin({ minify: MinimizerPlugin.esbuildMinify }),
      new MinimizerPlugin({ minify: MinimizerPlugin.uglifyJsMinify }),
      new MinimizerPlugin({ minify: [MinimizerPlugin.terserMinify, customMinify], minimizerOptions: [{}, {}] }),
      new MinimizerPlugin({ test: /\.css$/, minify: MinimizerPlugin.lightningCssMinify }),
    ],
  },
};
