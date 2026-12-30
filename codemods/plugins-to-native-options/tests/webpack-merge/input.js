const { merge } = require("webpack-merge");
const nodeExternals = require("webpack-node-externals");
const common = require("./common");

module.exports = merge(common, {
  externals: [nodeExternals()],
});
