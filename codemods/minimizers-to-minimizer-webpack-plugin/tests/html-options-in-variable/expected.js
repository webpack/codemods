const MinimizerPlugin = require("minimizer-webpack-plugin");

const swc = { minify: MinimizerPlugin.swcMinifyHtml };

module.exports = {
  optimization: {
    minimizer: [new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser, ...options }), new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser, ...options }), new MinimizerPlugin({ test: /\.html(\?.*)?$/i, minify: MinimizerPlugin.htmlMinifierTerser, ...swc })],
  },
};
