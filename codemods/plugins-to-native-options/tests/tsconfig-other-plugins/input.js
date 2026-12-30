const TsconfigPathsPlugin = require("tsconfig-paths-webpack-plugin");
const OtherPlugin = require("./other-plugin");

module.exports = {
  resolve: {
    plugins: [new TsconfigPathsPlugin(), new OtherPlugin()].filter(Boolean),
    symlinks: false,
  },
};
