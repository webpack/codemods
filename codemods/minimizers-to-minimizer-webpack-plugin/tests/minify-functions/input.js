const TerserPlugin = require("terser-webpack-plugin");

module.exports = {
  optimization: {
    minimizer: [
      new TerserPlugin({ minify: TerserPlugin.swcMinify, terserOptions: { compress: true } }),
      new TerserPlugin({ minify: TerserPlugin.esbuildMinify }),
      new TerserPlugin({ minify: TerserPlugin.uglifyJsMinify }),
      new TerserPlugin({ minify: [TerserPlugin.terserMinify, customMinify], terserOptions: [{}, {}] }),
      new TerserPlugin({ test: /\.css$/, minify: TerserPlugin.lightningCssMinify }),
    ],
  },
};
