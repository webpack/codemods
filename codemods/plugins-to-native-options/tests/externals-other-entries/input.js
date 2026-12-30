const nodeExternals = require("webpack-node-externals");

module.exports = {
  externals: [{ fsevents: "commonjs fsevents" }, nodeExternals({ allowlist: ["a"] }), /^aws-sdk/],
  externalsType: "commonjs",
};
