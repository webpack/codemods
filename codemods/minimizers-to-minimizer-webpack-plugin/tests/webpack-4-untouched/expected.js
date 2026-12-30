const TerserPlugin = require("terser-webpack-plugin");

module.exports = {
  optimization: { minimizer: [new TerserPlugin({ cache: true, sourceMap: true })] },
};
