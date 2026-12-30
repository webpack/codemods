const nodeExternals = require("webpack-node-externals");

const shared = [nodeExternals()];

module.exports = [
  { externalsPresets: { nodeModules: true } },
  { externals: shared },
];
