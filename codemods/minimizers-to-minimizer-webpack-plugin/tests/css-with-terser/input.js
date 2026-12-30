const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const TerserPlugin = require("terser-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new TerserPlugin({ minify: TerserPlugin.swcMinify }),
      new CssMinimizerPlugin({ minify: CssMinimizerPlugin.swcMinify }),
    ],
  },
};
