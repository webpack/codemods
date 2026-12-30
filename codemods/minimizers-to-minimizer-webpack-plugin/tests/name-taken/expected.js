const TerserPlugin = require("minimizer-webpack-plugin");
const MinimizerPlugin = require("./minimizer-plugin");

module.exports = { optimization: { minimizer: [new TerserPlugin(), new MinimizerPlugin()] } };
