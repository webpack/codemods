module.exports = {
  module: {
    rules: [
      {
        type: "javascript/auto",
        test: /\.json$/,
        loader: "file-loader",
        options: { name: "[name].[ext]" },
      },
      {
        test: /\.png$/,
        use: ["url-loader"],
        type: "javascript/auto",
      },
      { test: /\.txt$/, use: "raw-loader", type: "json" },
      { test: /\.svg$/, use: "raw-loader", parser: { amd: false } },
    ],
  },
};
