const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  optimization: { minimizer: ["...", new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify }), new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser })] },
};
