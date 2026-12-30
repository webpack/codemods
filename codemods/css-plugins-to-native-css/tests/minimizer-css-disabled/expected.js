const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizeOptions: { css: false }, minimizer: ["...", new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })] } };
