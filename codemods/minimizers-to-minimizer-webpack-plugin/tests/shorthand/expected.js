const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = { TerserPlugin: MinimizerPlugin, minimizer: new MinimizerPlugin() };
