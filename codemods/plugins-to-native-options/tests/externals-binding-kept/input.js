const nodeExternals = require("webpack-node-externals");

const shared = [nodeExternals()];

module.exports = [
  { externals: [nodeExternals()] },
  { externals: shared },
];
