const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

module.exports = {
  optimization: { minimizer: ["...", new CssMinimizerPlugin(), new HtmlMinimizerPlugin()] },
};
