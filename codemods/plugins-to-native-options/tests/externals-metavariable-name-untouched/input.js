const $NE = require("webpack-node-externals");

module.exports = {
  externals: [other(), $NE()],
};
