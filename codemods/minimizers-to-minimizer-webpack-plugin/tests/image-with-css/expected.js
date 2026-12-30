const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      "...",
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify }),
      new MinimizerPlugin({ test: /\.(jpe?g|png|gif|tif|webp|svg|avif|jxl)$/i, minify: { implementation: MinimizerPlugin.svgoMinify } }),
    ],
  },
};
