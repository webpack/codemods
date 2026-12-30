const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const options = require("./options");

module.exports = {
  optimization: {
    minimizer: [new CssMinimizerPlugin(options), new CssMinimizerPlugin({ ...options })],
  },
};
