const nodeExternals = require("webpack-node-externals");

module.exports = (env) => ({
  mode: env.mode,
  externals: [nodeExternals()],
});
