const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: [...otherMinimizers, new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })] } };
