const HtmlMinimizerPlugin = require("html-minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new HtmlMinimizerPlugin(),
      new HtmlMinimizerPlugin({ minimizerOptions: { collapseWhitespace: false } }),
      new HtmlMinimizerPlugin({ minify: HtmlMinimizerPlugin.swcMinify }),
      new HtmlMinimizerPlugin({ minify: HtmlMinimizerPlugin.swcMinifyFragment }),
      new HtmlMinimizerPlugin({ minify: [HtmlMinimizerPlugin.htmlMinifierTerser, HtmlMinimizerPlugin.minifyHtmlNode] }),
    ],
  },
};
