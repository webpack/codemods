const path = require("path");

module.exports = {
  entry: "./src/index.js",
  module: {
    rules: [
      { test: /\.css$/, type: "css" },
      { test: /\.js$/, include: path.resolve(__dirname, "src/workers"), loader: "worker-loader" },
    ],
  },
};
