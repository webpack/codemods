const TsconfigPathsPlugin = require("tsconfig-paths-webpack-plugin");

module.exports = {
  externalsPresets: { nodeModules: true },
  resolve: {
    plugins: [new TsconfigPathsPlugin({ configFile: "./tsconfig.json" })],
  },
};
