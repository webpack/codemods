const OtherPlugin = require("./other-plugin");

module.exports = {
  resolve: {
    plugins: [new OtherPlugin()].filter(Boolean),
    tsconfig: true,
    symlinks: false,
  },
};
