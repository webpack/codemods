const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");

const options = { warningsFilter: () => false };

module.exports = {
  optimization: { minimizer: [new CssMinimizerPlugin(options)] },
};
