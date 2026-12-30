const TerserPlugin = require("terser-webpack-plugin");

module.exports = {
  other: new OtherPlugin({ terserOptions: {} }),
  minimizer: new TerserPlugin({ terserOptions: { sourceMap: true, terserOptions: {} } }),
};
