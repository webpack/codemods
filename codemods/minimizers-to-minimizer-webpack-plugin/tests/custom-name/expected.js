const Minify = require("minimizer-webpack-plugin");

module.exports = { optimization: { minimizer: [new Minify()] } };
