const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

const swc = { minify: HtmlMinimizerPlugin.swcMinify };

module.exports = {
  optimization: {
    minimizer: [new HtmlMinimizerPlugin(options), new HtmlMinimizerPlugin({ ...options }), new HtmlMinimizerPlugin(swc)],
  },
};
