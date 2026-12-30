const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: ["...", new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify, minimizerOptions: { preset: ["default", { colormin: false, colormin: true }] } })] } };
