const TerserPlugin = require("terser-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new TerserPlugin({
        test: /\.js$/,
        extractComments: false,
        terserOptions: { compress: { drop_console: true } },
      }),
    ],
  },
};
