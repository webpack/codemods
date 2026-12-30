const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizeOptions: { css: { comments: false } }, minimizer: ["...", new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })] } };
