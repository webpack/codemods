const TerserPlugin = require("terser-webpack-plugin");

module.exports = { TerserPlugin, minimizer: new TerserPlugin() };
