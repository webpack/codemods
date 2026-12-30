const OptimizeCss = require("minimizer-webpack-plugin");

module.exports = {
  optimization: { minimizer: [new OptimizeCss({ test: /\.css(\?.*)?$/i, minify: OptimizeCss.cssnanoMinify })] },
};
