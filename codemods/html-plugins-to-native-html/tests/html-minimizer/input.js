const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: ["...", new HtmlMinimizerPlugin(), new HtmlMinimizerPlugin({ minify: HtmlMinimizerPlugin.swcMinify })],
  },
};
