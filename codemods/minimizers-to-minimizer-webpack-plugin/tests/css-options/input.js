const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new CssMinimizerPlugin({
        parallel: 4,
        minimizerOptions: {
          preset: ["default", { discardComments: { removeAll: true } }],
        },
      }),
      new CssMinimizerPlugin({ test: /\.foo\.css$/i }),
      new CssMinimizerPlugin({}),
      new CssMinimizerPlugin,
    ],
  },
};
