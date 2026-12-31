module.exports = {
  module: {
    rules: [
      { test: /\.js$/, include: `${__dirname}/src/background`, loader: "worker-loader" },
    ],
  },
};
