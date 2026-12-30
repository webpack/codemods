const OtherPlugin = require("./other-plugin");

module.exports = {
  externalsPresets: { nodeModules: true, node: true },
  plugins: [new OtherPlugin()],
  output: {
    copy: [{ from: "public" }],
  },
};
