const options = { limit: 1 };
const shared = {};

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options },
      { test: /\.b$/, loader: "file-loader", options: shared },
      { test: /\.c$/, loader: "file-loader", options: { ...shared } },
      { test: /\.d$/, loader: "file-loader", options: { outputPath: (url) => url } },
      { test: /\.e$/, loader: "file-loader", options: { publicPath: getPublicPath() } },
      { test: /\.f$/, loader: "file-loader", options: { postTransformPublicPath: (p) => p } },
      { test: /\.g$/, loader: "file-loader", options: { context: "src", name: "[path][name].[ext]" } },
      { test: /\.h$/, loader: "url-loader", options: { generator: (content) => content } },
      { test: /\.i$/, loader: "url-loader", options: { mimetype: false } },
      { test: /\.j$/, loader: "url-loader", options: { encoding: "utf8" } },
      { test: /\.k$/, loader: "url-loader", options: { limit: 1, fallback: "responsive-loader" } },
      { test: /\.l$/, loader: "file-loader", options: { name: "[name].[ext]", outputPath: "a/../b" } },
      { test: /\.m$/, loader: "file-loader", query: { name: "[name].[ext]" } },
      { ...shared, test: /\.n$/, loader: "file-loader" },
    ],
  },
};
