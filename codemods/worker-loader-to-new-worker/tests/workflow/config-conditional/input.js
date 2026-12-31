const isProduction = process.env.NODE_ENV === "production";

module.exports = {
  entry: "./src/index.js",
  module: {
    rules: [
      { test: /\.js$/, use: "babel-loader" },
      isProduction && { test: /\.worker\.js$/, loader: "worker-loader" },
      ...(isProduction ? [] : [{ test: /\.worker\.js$/, loader: "worker-loader" }]),
    ].filter(Boolean),
  },
};
