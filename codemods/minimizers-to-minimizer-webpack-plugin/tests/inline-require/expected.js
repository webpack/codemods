module.exports = {
  optimization: {
    minimizer: [new (require("minimizer-webpack-plugin"))({ minimizerOptions: {} })],
  },
};
