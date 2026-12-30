module.exports = {
  output: { assetModuleFilename: "assets/[name][ext]" },
  module: {
    rules: [
      { test: /\.png$/, use: "file-loader" },
      { test: /\.jpg$/, use: { loader: "url-loader", options: { limit: 100 } } },
      { test: /\.gif$/, use: { loader: "file-loader", options: { name: "[name].[ext]" } } },
    ],
  },
};
