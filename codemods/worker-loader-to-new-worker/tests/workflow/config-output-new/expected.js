module.exports = {
  output: {
    workerChunkFilename: "[name].worker.js",
  },
  entry: "./src/index.js",
  module: {
    rules: [
      { test: /\.js$/, use: "babel-loader" },
    ],
  },
};
