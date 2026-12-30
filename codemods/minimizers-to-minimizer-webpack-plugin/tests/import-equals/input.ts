import TerserPlugin = require("terser-webpack-plugin");

export = { optimization: { minimizer: [new TerserPlugin()] } };
