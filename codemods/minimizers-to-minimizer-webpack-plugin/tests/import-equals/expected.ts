import TerserPlugin = require("minimizer-webpack-plugin");

export = { optimization: { minimizer: [new TerserPlugin()] } };
