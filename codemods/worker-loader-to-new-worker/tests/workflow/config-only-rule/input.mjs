export default {
  entry: "./src/index.js",
  module: {
    rules: [{ test: /\.worker\.js$/i, loader: "worker-loader", options: { esModule: false } }],
  },
};
