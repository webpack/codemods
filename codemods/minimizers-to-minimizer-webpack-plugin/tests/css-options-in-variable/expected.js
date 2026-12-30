const MinimizerPlugin = require("minimizer-webpack-plugin");
const options = require("./options");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify, ...options }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify, ...getOptions("css") }),
      new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify, ...options }),
      new MinimizerPlugin({
        test: /\.css(\?.*)?$/i,
        parallel: 2,
        ...options.css,
        minify: MinimizerPlugin.swcMinifyCss,
      }),
    ],
  },
};
