const { nodeExternals } = require("rollup-plugin-node-externals");
const TsconfigPathsPlugin = require("./my-plugin");

module.exports = {
  externals: [nodeExternals()],
  resolve: { plugins: [new TsconfigPathsPlugin()] },
};
