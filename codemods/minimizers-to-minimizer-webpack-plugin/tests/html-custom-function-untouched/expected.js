const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new HtmlMinimizerPlugin(),
      new HtmlMinimizerPlugin({ minify: async (input, options) => ({ code: Object.values(input)[0].trim() }) }),
    ],
  },
};
