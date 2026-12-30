const MinimizerPlugin = require("minimizer-webpack-plugin");

module.exports = {
  other: new OtherPlugin({ terserOptions: {} }),
  minimizer: new MinimizerPlugin({ minimizerOptions: { sourceMap: true, terserOptions: {} } }),
};
