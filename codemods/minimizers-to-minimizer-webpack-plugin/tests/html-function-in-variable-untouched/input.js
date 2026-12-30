const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

const options = { minify: async (input, options) => minify(input, options) };

module.exports = {
  optimization: { minimizer: [new HtmlMinimizerPlugin(options), new HtmlMinimizerPlugin({ ...options })] },
};
