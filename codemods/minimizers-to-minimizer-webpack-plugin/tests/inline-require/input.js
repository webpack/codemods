module.exports = {
  optimization: {
    minimizer: [new (require("terser-webpack-plugin"))({ terserOptions: {} })],
  },
};
