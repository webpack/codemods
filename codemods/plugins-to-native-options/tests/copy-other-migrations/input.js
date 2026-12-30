const nodeExternals = require("webpack-node-externals");
const CopyPlugin = require("copy-webpack-plugin");
const OtherPlugin = require("./other-plugin");

module.exports = {
  externalsPresets: { node: true },
  plugins: [new CopyPlugin({ patterns: [{ from: "public" }] }), new OtherPlugin()],
  externals: [nodeExternals()],
};
