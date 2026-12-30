const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizeOptions: { ...options }, minimizer: ["...", new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })] } };
