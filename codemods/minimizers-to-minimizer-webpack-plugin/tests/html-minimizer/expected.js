const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser }),
      new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser, minimizerOptions: { collapseWhitespace: false } }),
      new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.swcMinifyHtml }),
      new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.swcMinifyHtmlFragment }),
      new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: [MinimizerPlugin.htmlMinifierTerser, MinimizerPlugin.minifyHtmlNode] }),
    ],
  },
};
