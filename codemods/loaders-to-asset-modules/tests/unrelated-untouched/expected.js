import text from "!!raw-loader!./file.txt";

const entry = { loader: "file-loader", options: {} };

module.exports = {
  module: {
    rules: [
      { test: /\.css$/, use: ["style-loader", "css-loader"] },
      { test: /\.png$/, use: [entry] },
    ],
  },
};
