module.exports = {
  module: {
    rules: [
      {
        test: /\.json$/,
        type: "asset/resource",
        generator: { filename: "[name][ext]" },
      },
      {
        test: /\.png$/,
        type: "asset/inline",
      },
      { test: /\.txt$/, use: "raw-loader", type: "json" },
      { test: /\.svg$/, use: "raw-loader", parser: { amd: false } },
    ],
  },
};
