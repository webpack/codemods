const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizeOptions: { javascript: { compress: false } }, minimizer: [new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })] } };
