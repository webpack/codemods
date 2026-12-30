const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: ["...", isProduction && new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })].filter(Boolean) } };
