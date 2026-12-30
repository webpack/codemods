const TerserPlugin = require("terser-webpack-plugin");
const MinimizerPlugin = require("./minimizer-plugin");

module.exports = { optimization: { minimizer: [new TerserPlugin(), new MinimizerPlugin()] } };
