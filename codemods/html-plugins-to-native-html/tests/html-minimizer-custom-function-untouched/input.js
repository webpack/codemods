const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: ["...", new HtmlMinimizerPlugin({ minify: async (input, options) => minify(input, options) })],
  },
};
