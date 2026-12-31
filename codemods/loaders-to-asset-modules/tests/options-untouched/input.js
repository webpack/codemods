const shared = {};

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: { publicPath: getPublicPath() } },
      { test: /\.b$/, loader: "file-loader", options: { context: "src", name: "[path][name].[ext]" } },
      { test: /\.c$/, loader: "url-loader", options: { mimetype: false } },
      { test: /\.d$/, loader: "url-loader", options: { encoding: "utf8" } },
      { test: /\.e$/, loader: "url-loader", options: { limit: 1, fallback: "responsive-loader" } },
      { test: /\.f$/, loader: "file-loader", options: { name: "[name].[ext]", outputPath: "a/../b" } },
      { test: /\.g$/, loader: "file-loader", query: { name: "[name].[ext]" } },
      { ...shared, test: /\.h$/, loader: "file-loader" },
    ],
  },
};
