const workerOptions = { filename: "[name].worker.js" };
const workerRule = {
  test: /\.worker\.js$/,
  use: [{ loader: "worker-loader", options: workerOptions }],
};

module.exports = {
  entry: "./src/index.js",
  module: {
    rules: [{ test: /\.js$/, use: "babel-loader" }, workerRule],
  },
};
