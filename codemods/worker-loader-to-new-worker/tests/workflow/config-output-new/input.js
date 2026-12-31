module.exports = {
  entry: "./src/index.js",
  module: {
    rules: [
      {
        test: /\.worker\.js$/,
        loader: "worker-loader",
        options: { filename: "[name].worker.js" },
      },
      { test: /\.js$/, use: "babel-loader" },
    ],
  },
};
