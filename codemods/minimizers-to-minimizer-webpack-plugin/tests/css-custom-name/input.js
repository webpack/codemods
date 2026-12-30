const OptimizeCss = require("css-minimizer-webpack-plugin");

module.exports = {
  optimization: { minimizer: [new OptimizeCss()] },
};
