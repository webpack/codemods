const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({
        test: /\.js$/,
        extractComments: false,
        minimizerOptions: { compress: { drop_console: true } },
      }),
    ],
  },
};
