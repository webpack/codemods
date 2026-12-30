const $externals = require("webpack-node-externals");

module.exports = {
  externals: [$externals()],
};
