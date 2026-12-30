const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: ["...", new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser }), new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.swcMinifyHtml })],
  },
};
