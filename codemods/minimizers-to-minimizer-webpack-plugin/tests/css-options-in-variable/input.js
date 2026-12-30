const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const options = require("./options");

module.exports = {
  optimization: {
    minimizer: [
      new CssMinimizerPlugin(options),
      new CssMinimizerPlugin(getOptions("css")),
      new CssMinimizerPlugin({ ...options }),
      new CssMinimizerPlugin({
        parallel: 2,
        ...options.css,
        minify: CssMinimizerPlugin.swcMinify,
      }),
    ],
  },
};
