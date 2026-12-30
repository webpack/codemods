const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

module.exports = {
  optimization: { minimizer: [new HtmlMinimizerPlugin(options), new HtmlMinimizerPlugin({ ...options })] },
};
