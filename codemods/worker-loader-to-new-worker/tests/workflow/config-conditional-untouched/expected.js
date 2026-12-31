module.exports = {
  module: {
    rules: [
      isProduction && { test: /\.worker\.js$/, loader: "worker-loader" },
    ],
  },
};
