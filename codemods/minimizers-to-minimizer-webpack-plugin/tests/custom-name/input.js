const Minify = require("terser-webpack-plugin");

module.exports = { optimization: { minimizer: [new Minify()] } };
