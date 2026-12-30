const CopyPlugin = require("copy-webpack-plugin");
const common = require("./common");

module.exports = {
  ...common,
  output: { ...common.output },
  plugins: [...common.plugins, new CopyPlugin({ patterns: ["public"] })],
};
