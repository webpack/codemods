const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({ minify: MinimizerPlugin.swcMinify }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.swcMinifyCss }),
    ],
  },
};
